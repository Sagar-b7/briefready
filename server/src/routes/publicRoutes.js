import express from 'express';
import { z } from 'zod';
import { config, getPublicEngineInfo } from '../config.js';
import { getDbStatus, query, testDbConnection } from '../db.js';
import { DECISION_SLOTS, FIVE_RULES, VAGUE_WORDS } from '../rules.js';
import { SAMPLE_REQUESTS, WORKED_EXAMPLE_REPLIES } from '../samples.js';
import { runFullAnalysis } from '../analysisPipeline.js';
import { reverifyBrief } from '../verifier.js';
import { buildSpecification, proposeUpdatesFromReplies } from '../srsBuilder.js';
import { generateUmlDiagrams } from '../umlGenerator.js';
import { createRateLimiter } from '../auth.js';

const router = express.Router();
const publicAnalyseLimiter = createRateLimiter({ max: config.rateLimitMax, windowMs: config.rateLimitWindowMs });
const contactLimiter = createRateLimiter({ max: 10, windowMs: 60_000 });

const FALLBACK_PORTFOLIO = [
  {
    id: 'demo-1',
    title: 'Sample Drafting Brief Flow (Demo Entry)',
    description: 'Demonstration entry illustrating how BriefReady separates confirmed, unclear, and missing items for an online store brief.',
    details: 'Sample/demo entry only — connect MySQL and edit inside Developer Dashboard to add real organisation projects.',
    image_path_or_url: '',
    project_url: '',
    technology_stack: 'React, Express, MySQL, Three.js',
    is_sample_demo: 1,
  },
  {
    id: 'demo-2',
    title: 'Sample Clinic Booking Specification (Demo Entry)',
    description: 'Demonstration entry showing how vague phrases like "clean site" and "next month" become clear questions before quoting.',
    details: 'Sample/demo entry only — not a completed client project.',
    image_path_or_url: '',
    project_url: '',
    technology_stack: 'React, Tailwind CSS, Node.js, MySQL',
    is_sample_demo: 1,
  },
];

router.get('/health', async (req, res) => {
  // Keep the full health check for operators. Public analysis never queries TiDB.
  if (req.query.scope === 'analysis') {
    res.set('Cache-Control', 'private, max-age=5');
    return res.json({ ok: true, engine: getPublicEngineInfo() });
  }
  await testDbConnection();
  res.set('Cache-Control', 'no-store');
  res.json({
    ok: true,
    service: 'BriefReady API',
    engine: getPublicEngineInfo(),
    database: getDbStatus(),
  });
});

router.get('/rules', (_req, res) => {
  res.json({
    fiveRules: FIVE_RULES,
    decisionSlots: DECISION_SLOTS,
    vagueWords: VAGUE_WORDS,
  });
});

router.get('/samples', (_req, res) => {
  res.json({
    samples: SAMPLE_REQUESTS,
    workedExampleReplies: WORKED_EXAMPLE_REPLIES,
  });
});

// Public portfolio (reads MySQL when connected; otherwise clearly labeled demo entries)
router.get('/public/portfolio', async (_req, res) => {
  if (!getDbStatus().connected) {
    return res.json({
      source: 'demo-fallback',
      items: FALLBACK_PORTFOLIO,
    });
  }
  try {
    const rows = await query(
      `SELECT id, title, description, details, image_path_or_url, project_url, technology_stack, is_sample_demo, created_at
       FROM portfolio_projects
       WHERE visibility = 'public'
       ORDER BY created_at DESC`,
    );
    return res.json({ source: 'mysql', items: rows });
  } catch {
    return res.json({ source: 'demo-fallback', items: FALLBACK_PORTFOLIO });
  }
});

// Public contact/site settings (never fabricates real contact details)
router.get('/public/settings', async (_req, res) => {
  const empty = {
    contact_email: '',
    contact_phone: '',
    contact_address: '',
    social_github: '',
    social_linkedin: '',
    organisation_note: 'Contact details can be configured in Developer Settings once connected to MySQL.',
  };
  if (!getDbStatus().connected) {
    return res.json({ source: 'unconfigured', settings: empty });
  }
  try {
    const rows = await query('SELECT setting_key, setting_value FROM site_settings');
    const settings = { ...empty };
    for (const r of rows) {
      settings[r.setting_key] = r.setting_value || '';
    }
    return res.json({ source: 'mysql', settings });
  } catch {
    return res.json({ source: 'unconfigured', settings: empty });
  }
});

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(150),
  email: z.string().trim().email('Please enter a valid email address').max(191),
  subject: z.string().trim().min(2, 'Please enter a subject').max(200),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(3000),
});

router.post('/public/contact', contactLimiter, async (req, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid contact form submission' });
  }
  if (!getDbStatus().connected) {
    return res.status(503).json({
      error: 'MySQL database is not connected right now, so messages cannot be saved. Please configure MySQL and retry.',
      code: 'DB_DISCONNECTED',
    });
  }
  try {
    await query(
      `INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)`,
      [parsed.data.name, parsed.data.email, parsed.data.subject, parsed.data.message],
    );
    return res.status(201).json({ ok: true, message: 'Thank you. Your message has been recorded.' });
  } catch {
    return res.status(500).json({ error: 'Could not save your message. Please try again.' });
  }
});

// NO-LOGIN public core flow: POST /api/analyse
router.post('/analyse', publicAnalyseLimiter, async (req, res) => {
  const rawText = req.body?.text;
  const projectTypeHint = req.body?.projectType || 'auto';

  if (typeof rawText !== 'string' || !rawText.trim()) {
    return res.status(400).json({ error: 'Please paste a project request before analysing.' });
  }
  if (rawText.length > config.maxRequestChars) {
    return res.status(413).json({
      error: `Request is too long (${rawText.length} characters). Please trim under ${config.maxRequestChars} characters.`,
      code: 'REQUEST_TOO_LONG',
    });
  }

  try {
    const result = await runFullAnalysis(rawText, projectTypeHint);
    return res.json(result);
  } catch (err) {
    const isTimeout = err.name === 'AbortError';
    const isSchema = err.code === 'INVALID_MODEL_SCHEMA';
    return res.status(isTimeout ? 504 : isSchema ? 502 : 500).json({
      error: isTimeout
        ? 'The model service timed out. Your request text has been kept — please retry.'
        : isSchema
          ? err.message
          : 'Could not analyse the request. Your text has been preserved — please retry.',
      code: isTimeout ? 'MODEL_TIMEOUT' : isSchema ? 'INVALID_MODEL_SCHEMA' : 'ANALYSE_FAILED',
    });
  }
});

router.post('/verify', (req, res) => {
  const brief = req.body?.brief;
  if (!brief || typeof brief !== 'object') {
    return res.status(400).json({ error: 'Missing brief payload.' });
  }
  return res.json(reverifyBrief(brief));
});

router.post('/apply-answers', publicAnalyseLimiter, (req, res) => {
  const { brief, replies } = req.body || {};
  if (!brief || typeof brief !== 'object') {
    return res.status(400).json({ error: 'Missing brief payload.' });
  }
  return res.json(proposeUpdatesFromReplies(brief, replies));
});

router.post('/specification', publicAnalyseLimiter, (req, res) => {
  const { brief, clientAgreedSummary } = req.body || {};
  if (!brief || typeof brief !== 'object') {
    return res.status(400).json({ error: 'Missing brief payload.' });
  }
  return res.json(buildSpecification(brief, Boolean(clientAgreedSummary)));
});

// Regenerate dynamic UML diagrams live as the user answers discovery questions
router.post('/uml', publicAnalyseLimiter, (req, res) => {
  const { sourceText = '', items = [], developerQuestions = [], projectType = 'auto' } = req.body || {};
  const bundle = generateUmlDiagrams({
    sourceText,
    items,
    developerQuestions,
    projectTypeHint: projectType,
  });
  return res.json(bundle);
});

// Public export endpoint for /try (supports PDF, DOCX with embedded PNGs, and Markdown .md)
router.post('/export/srs', publicAnalyseLimiter, async (req, res) => {
  const {
    format = 'pdf',
    projectName = 'BriefReady Project',
    domainLabel = '',
    version = 1,
    summary = '',
    functionalRequirements = [],
    nonFunctionalRequirements = [],
    constraints = [],
    developerQuestions = [],
    umlDiagrams = [],
    diagramImages = {},
  } = req.body || {};

  const safeSlug = String(projectName || 'briefready').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'briefready';
  const payload = {
    projectName,
    domainLabel,
    version,
    generatedAt: new Date().toISOString(),
    summary,
    functionalRequirements,
    nonFunctionalRequirements,
    constraints,
    developerQuestions,
    umlDiagrams,
    diagramImages,
  };

  try {
    const { generateSrsDocxBuffer, generateSrsMarkdown, generateSrsPdfBuffer } =
      await import('../srsExporter.js');
    const fmt = String(format).toLowerCase();
    if (fmt === 'md' || fmt === 'markdown') {
      const md = generateSrsMarkdown(payload);
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeSlug}-SRS-v${version}.md"`);
      return res.send(md);
    }
    if (fmt === 'docx') {
      const buf = await generateSrsDocxBuffer(payload);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      res.setHeader('Content-Disposition', `attachment; filename="${safeSlug}-SRS-v${version}.docx"`);
      return res.send(buf);
    }
    const pdfBuf = await generateSrsPdfBuffer(payload);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeSlug}-SRS-v${version}.pdf"`);
    return res.send(pdfBuf);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to export SRS document.' });
  }
});

export default router;
