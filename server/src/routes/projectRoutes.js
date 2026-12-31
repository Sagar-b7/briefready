import express from 'express';
import { z } from 'zod';
import { getDbStatus, query, withTransaction } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';
import { runFullAnalysis } from '../analysisPipeline.js';
import { quoteExistsInText } from '../verifier.js';
import { generateUmlDiagrams } from '../umlGenerator.js';

const router = express.Router();

function ensureDb(res) {
  if (!getDbStatus().connected) {
    res.status(503).json({
      error: 'MySQL database is not connected. Configure DB_* in .env and run npm run db:init.',
      code: 'DB_DISCONNECTED',
    });
    return false;
  }
  return true;
}

function generateProjectCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  const ts = Date.now().toString(36).slice(-4).toUpperCase();
  return `BR-${ts}-${num}`;
}

function buildEditableBriefText(projectName, originalRequest, analysis) {
  const confirmed = analysis.items.filter((i) => i.status === 'confirmed');
  const unclear = analysis.items.filter((i) => i.status === 'unclear');
  const missing = analysis.items.filter((i) => i.status === 'missing');

  return [
    `PROJECT BRIEF: ${projectName}`,
    '====================================',
    '',
    'SUMMARY',
    analysis.summary || 'To be confirmed.',
    '',
    'CONFIRMED REQUIREMENTS',
    ...(confirmed.length
      ? confirmed.map((i) => `- [${i.requirement_code}] ${i.statement}${i.quote ? ` (Evidence: "${i.quote}")` : ''}`)
      : ['- To be confirmed.']),
    '',
    'UNCLEAR WORDING (TO BE CONFIRMED)',
    ...(unclear.length
      ? unclear.map((i) => `- [${i.requirement_code}] ${i.statement} — To be confirmed. (${i.reason || 'Needs clarification'})`)
      : ['- None flagged.']),
    '',
    'MISSING DECISIONS (TO BE CONFIRMED)',
    ...(missing.length
      ? missing.map((i) => `- [${i.requirement_code}] ${i.statement} — To be confirmed.`)
      : ['- None missing.']),
    '',
    'DELIVERABLES CHECKLIST',
    ...(analysis.deliverables.length
      ? analysis.deliverables.map((d) => `[ ] ${d.title} — ${d.proposedDoD} (needs agreement)`)
      : ['[ ] To be confirmed.']),
    '',
    'ORIGINAL REQUEST (PRESERVED VERBATIM)',
    `"${originalRequest.trim()}"`,
  ].join('\n');
}

async function loadProjectIfAllowed(projectId, user, res) {
  const rows = await query(
    `SELECT p.*, u.full_name AS customer_name, u.email AS customer_email
     FROM projects p
     JOIN users u ON u.id = p.customer_id
     WHERE p.id = ?`,
    [projectId],
  );
  const project = rows[0];
  if (!project) {
    res.status(404).json({ error: 'Project not found.' });
    return null;
  }
  if (user.role !== 'developer' && Number(project.customer_id) !== Number(user.id)) {
    res.status(403).json({
      error: 'You do not have permission to view or modify this project.',
      code: 'FORBIDDEN_PROJECT',
    });
    return null;
  }
  return project;
}

function parseJsonField(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

async function resetApproval(conn, projectId) {
  await conn.execute("UPDATE srs_documents SET approval_status = 'outdated' WHERE project_id = ? AND approval_status = 'approved'", [projectId]);
  await conn.execute(`UPDATE projects SET current_status = IF(customer_confirmed_all = 1, 'srs_outdated', current_status),
    customer_confirmed_all = 0, customer_confirmed_at = NULL WHERE id = ?`, [projectId]);
}

async function persistAnalysisIntoProject(projectId, projectName, originalRequest, analysis, actorUserId) {
  await withTransaction(async (conn) => {
    await resetApproval(conn, projectId);
    // Replace the analysis while keeping brief and document versions.
    await conn.execute('DELETE FROM clarification_questions WHERE project_id = ?', [projectId]);
    await conn.execute('DELETE FROM deliverables WHERE project_id = ?', [projectId]);
    await conn.execute('DELETE FROM requirements WHERE project_id = ?', [projectId]);

    const itemIdToDbId = new Map();
    for (const item of analysis.items) {
      const sourceOrigin =
        item.source === 'Decision list'
          ? 'decision_list'
          : item.source === 'Reply'
            ? 'reply'
            : item.source === 'Request; reply'
              ? 'request_and_reply'
              : 'request';
      const [res] = await conn.execute(
        `INSERT INTO requirements
          (project_id, requirement_code, slot, requirement_type, requirement_description,
           classification, original_evidence, quote_verified, reason, suggested_choices,
           source_origin, priority, is_important, confirmation_status, flags)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
        [
          projectId,
          item.requirement_code,
          item.slot || 'features',
          item.requirement_type || 'general',
          item.statement,
          item.status,
          item.quote || '',
          item.quoteVerified ? 1 : 0,
          item.reason || '',
          item.choices || '',
          sourceOrigin,
          item.moscow_priority || 'Must',
          item.important ? 1 : 0,
          JSON.stringify(item.flags || []),
        ],
      );
      itemIdToDbId.set(item.id, res.insertId);
    }

    for (const q of analysis.questions || []) {
      const linkedReqId = q.linkedItemId ? itemIdToDbId.get(q.linkedItemId) || null : null;
      await conn.execute(
        `INSERT INTO clarification_questions
          (project_id, requirement_id, question_text, settles_label, priority, is_important, sent_to_customer, question_status)
         VALUES (?, ?, ?, ?, ?, ?, 1, 'open')`,
        [
          projectId,
          linkedReqId,
          q.text,
          q.settles || '',
          q.priority || 5,
          q.important ? 1 : 0,
        ],
      );
    }

    for (const del of analysis.deliverables || []) {
      const linkedReqId = del.sourceItemId ? itemIdToDbId.get(del.sourceItemId) || null : null;
      await conn.execute(
        `INSERT INTO deliverables
          (project_id, requirement_id, title, description, definition_of_done, agreement_status, status)
         VALUES (?, ?, ?, ?, ?, 'needs_agreement', 'pending')`,
        [
          projectId,
          linkedReqId,
          del.title,
          del.proposedDoD || del.title,
          del.proposedDoD || '',
        ],
      );
    }

    const briefContent = buildEditableBriefText(projectName, originalRequest, analysis);
    const [briefVersions] = await conn.execute(
      'SELECT COALESCE(MAX(version), 0) AS max_ver FROM project_briefs WHERE project_id = ?',
      [projectId],
    );
    const nextBriefVer = Number(briefVersions[0]?.max_ver || 0) + 1;
    await conn.execute(
      `INSERT INTO project_briefs (project_id, content, summary, version, updated_by)
       VALUES (?, ?, ?, ?, ?)`,
      [projectId, briefContent, analysis.summary || '', nextBriefVer, actorUserId || null],
    );

    await conn.execute(
      `UPDATE projects
       SET current_status = 'analysed',
           analysis_engine = ?,
           potential_contradictions = ?,
           unsupported_assumptions = ?,
           risks = ?,
           unused_sentences = ?,
           completeness_score = ?,
           customer_confirmed_all = 0
       WHERE id = ?`,
      [
        analysis.engine?.model || 'Local Demo Extractor',
        JSON.stringify(analysis.contradictions || []),
        JSON.stringify(analysis.unsupportedAssumptions || []),
        JSON.stringify(analysis.risks || []),
        JSON.stringify(analysis.unusedSentences || []),
        Number(analysis.completenessScore || 0),
        projectId,
      ],
    );

    await conn.execute(
      `INSERT INTO project_change_history
        (project_id, changed_by, change_type, change_description, impact_note)
       VALUES (?, ?, 'analysis_completed', ?, ?)`,
      [
        projectId,
        actorUserId || null,
        `Analysis completed (${analysis.items.length} items, ${analysis.questions.length} questions generated)`,
        `Engine: ${analysis.engine?.model || 'local-demo'}`,
      ],
    );
  });
}

function computeSrsReadiness(project, requirements) {
  const blockers = [];
  const important = requirements.filter((r) => Boolean(r.is_important));
  for (const req of important) {
    if (req.classification === 'missing' || req.classification === 'unclear') {
      blockers.push({
        id: req.id,
        requirement_code: req.requirement_code,
        description: req.requirement_description,
        classification: req.classification,
        reason:
          req.classification === 'missing'
            ? 'Important missing decision is not yet resolved.'
            : 'Important requirement wording is still unclear.',
      });
    }
  }
  const confirmedOrResolved = requirements.filter(
    (r) =>
      r.is_important &&
      (r.classification === 'confirmed' || r.classification === 'excluded' || r.classification === 'not_applicable'),
  );
  const unconfirmedByClient = confirmedOrResolved.filter(
    (r) => r.confirmation_status !== 'customer_confirmed' && !project.customer_confirmed_all,
  );
  if (unconfirmedByClient.length > 0) {
    blockers.push({
      id: 'client-confirm',
      requirement_code: 'CONFIRM',
      description: 'Explicit customer confirmation required',
      classification: 'missing',
      reason: `${unconfirmedByClient.length} important requirement(s) still need explicit customer confirmation.`,
    });
  }
  if (!project.customer_confirmed_all) {
    blockers.push({
      id: 'client-signoff',
      requirement_code: 'SIGN-OFF',
      description: 'Final customer review approval',
      classification: 'missing',
      reason: 'The customer has not yet clicked "Confirm All Requirements".',
    });
  }
  return {
    ready: blockers.length === 0 && requirements.some((r) => r.classification === 'confirmed'),
    blockers,
  };
}

// POST /api/projects — Customer creates project request and runs analysis immediately
const createProjectSchema = z.object({
  project_name: z.string().trim().min(2, 'Project name is required').max(200),
  original_request: z.string().trim().min(5, 'Please paste your project request').max(6000),
  category: z.string().trim().max(80).optional().default('auto'),
  supporting_info: z.string().trim().max(3000).optional().default(''),
});

router.post('/', requireAuth, requireRole('customer'), async (req, res) => {
  if (!ensureDb(res)) return;
  const parsed = createProjectSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project data' });
  }

  try {
    const projectCode = generateProjectCode();
    const insert = await query(
      `INSERT INTO projects (project_code, customer_id, project_name, category, supporting_info, original_request, current_status)
       VALUES (?, ?, ?, ?, ?, ?, 'submitted')`,
      [
        projectCode,
        req.user.id,
        parsed.data.project_name,
        parsed.data.category || 'auto',
        parsed.data.supporting_info || null,
        parsed.data.original_request, // preserved verbatim!
      ],
    );
    const projectId = insert.insertId;

    // Immediately run structured analysis pipeline
    const analysis = await runFullAnalysis(parsed.data.original_request, parsed.data.category || 'auto');
    await persistAnalysisIntoProject(
      projectId,
      parsed.data.project_name,
      parsed.data.original_request,
      analysis,
      req.user.id,
    );

    return res.status(201).json({
      id: projectId,
      project_code: projectCode,
      current_status: 'analysed',
      analysis_engine: analysis.engine?.model,
    });
  } catch (err) {
    return res.status(500).json({
      error: 'Project was submitted or failed during analysis. Please retry.',

    });
  }
});

// GET /api/projects — Customer sees own projects; developer sees all projects (filterable by status)
router.get('/', requireAuth, async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const statusFilter = req.query.status;
    const params = [];
    let where = '';

    if (req.user.role !== 'developer') {
      where = 'WHERE p.customer_id = ?';
      params.push(req.user.id);
    } else if (statusFilter && statusFilter !== 'all') {
      where = 'WHERE p.current_status = ?';
      params.push(statusFilter);
    }

    const rows = await query(
      `SELECT p.id, p.project_code, p.customer_id, u.full_name AS customer_name, u.email AS customer_email,
              p.project_name, p.category, p.current_status, p.completeness_score,
              p.customer_confirmed_all, p.analysis_engine, p.created_at, p.updated_at,
              (SELECT COUNT(*) FROM requirements r WHERE r.project_id = p.id AND r.classification = 'confirmed') AS confirmed_count,
              (SELECT COUNT(*) FROM requirements r WHERE r.project_id = p.id AND r.classification = 'unclear') AS unclear_count,
              (SELECT COUNT(*) FROM requirements r WHERE r.project_id = p.id AND r.classification = 'missing') AS missing_count,
              (SELECT COUNT(*) FROM clarification_questions q WHERE q.project_id = p.id AND q.question_status = 'open') AS open_questions_count
       FROM projects p
       JOIN users u ON u.id = p.customer_id
       ${where}
       ORDER BY p.updated_at DESC`,
      params,
    );
    return res.json({ projects: rows });
  } catch {
    return res.status(500).json({ error: 'Could not load projects.' });
  }
});

// GET /api/projects/:id — Full shared project workspace payload
router.get('/:id', requireAuth, async (req, res) => {
  if (!ensureDb(res)) return;
  const projectId = Number(req.params.id);
  const project = await loadProjectIfAllowed(projectId, req.user, res);
  if (!project) return;

  try {
    const requirements = await query(
      'SELECT * FROM requirements WHERE project_id = ? ORDER BY id ASC',
      [projectId],
    );
    const questions = await query(
      'SELECT * FROM clarification_questions WHERE project_id = ? ORDER BY priority ASC, id ASC',
      [projectId],
    );
    const qIds = questions.map((q) => q.id);
    let responses = [];
    if (qIds.length > 0) {
      const placeholders = qIds.map(() => '?').join(',');
      responses = await query(
        `SELECT r.*, u.full_name AS responder_name
         FROM clarification_responses r
         JOIN users u ON u.id = r.customer_id
         WHERE r.question_id IN (${placeholders})
         ORDER BY r.created_at DESC`,
        qIds,
      );
    }
    const questionsWithReplies = questions.map((q) => ({
      ...q,
      responses: responses.filter((r) => Number(r.question_id) === Number(q.id)),
    }));

    const deliverables = await query(
      'SELECT * FROM deliverables WHERE project_id = ? ORDER BY id ASC',
      [projectId],
    );
    const briefs = await query(
      'SELECT * FROM project_briefs WHERE project_id = ? ORDER BY version DESC LIMIT 1',
      [projectId],
    );
    const srsDocs = await query(
      'SELECT * FROM srs_documents WHERE project_id = ? ORDER BY version DESC',
      [projectId],
    );
    const history = await query(
      `SELECT h.*, u.full_name AS actor_name, u.role AS actor_role
       FROM project_change_history h
       LEFT JOIN users u ON u.id = h.changed_by
       WHERE h.project_id = ?
       ORDER BY h.created_at DESC LIMIT 60`,
      [projectId],
    );

    const parsedRequirements = requirements.map((r) => ({
      ...r,
      is_important: Boolean(r.is_important),
      quote_verified: Boolean(r.quote_verified),
      flags: parseJsonField(r.flags, []),
    }));

    const parsedSrs = srsDocs.map((s) => {
      const storedUml = parseJsonField(s.uml_diagrams, null);
      const umlBundle = storedUml && Array.isArray(storedUml) && storedUml.length > 0
        ? { diagrams: storedUml }
        : generateUmlDiagrams({
            sourceText: project.original_request,
            items: parsedRequirements,
            projectTypeHint: project.category || 'auto',
          });
      return {
        ...s,
        functional_requirements: parseJsonField(s.functional_requirements, []),
        non_functional_requirements: parseJsonField(s.non_functional_requirements, []),
        uml_diagrams: umlBundle.diagrams || [],
      };
    });

    const liveUml = generateUmlDiagrams({
      sourceText: project.original_request,
      items: parsedRequirements,
      projectTypeHint: project.category || 'auto',
    });

    const readiness = computeSrsReadiness(project, parsedRequirements);

    return res.json({
      project: {
        ...project,
        customer_confirmed_all: Boolean(project.customer_confirmed_all),
        potential_contradictions: parseJsonField(project.potential_contradictions, []),
        unsupported_assumptions: parseJsonField(project.unsupported_assumptions, []),
        risks: parseJsonField(project.risks, []),
        unused_sentences: parseJsonField(project.unused_sentences, []),
      },
      requirements: parsedRequirements,
      questions: questionsWithReplies,
      deliverables,
      latestBrief: briefs[0] || null,
      srsDocuments: parsedSrs,
      latestSrs: parsedSrs[0] || null,
      liveUml,
      readiness,
      history,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Could not load project details.' });
  }
});

// POST /api/projects/:id/analyse — Re-run analysis on preserved original_request
router.post('/:id/analyse', requireAuth, async (req, res) => {
  if (!ensureDb(res)) return;
  const projectId = Number(req.params.id);
  const project = await loadProjectIfAllowed(projectId, req.user, res);
  if (!project) return;

  try {
    const analysis = await runFullAnalysis(project.original_request, project.category || 'auto');
    await persistAnalysisIntoProject(
      projectId,
      project.project_name,
      project.original_request,
      analysis,
      req.user.id,
    );
    return res.json({ ok: true, analysis_engine: analysis.engine?.model });
  } catch (err) {
    return res.status(500).json({ error: 'Analysis failed. Please retry.' });
  }
});

// PATCH /api/projects/:id/status — Developer updates workflow status
router.patch('/:id/status', requireAuth, requireRole('developer'), async (req, res) => {
  if (!ensureDb(res)) return;
  const projectId = Number(req.params.id);
  const status = req.body?.current_status;
  const allowed = ['submitted', 'analysed', 'clarifying', 'ready_for_confirmation', 'confirmed', 'srs_generated', 'srs_outdated'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid project status.' });
  }
  await query('UPDATE projects SET current_status = ? WHERE id = ?', [status, projectId]);
  await query(
    `INSERT INTO project_change_history (project_id, changed_by, change_type, change_description, new_value)
     VALUES (?, ?, 'status_change', 'Project status updated', ?)`,
    [projectId, req.user.id, status],
  );
  return res.json({ ok: true });
});

// PATCH /api/projects/:id/requirements/:reqId — Update requirement & track change / outdated SRS
router.patch('/:id/requirements/:reqId', requireAuth, async (req, res) => {
  if (!ensureDb(res)) return;
  const projectId = Number(req.params.id);
  const reqId = Number(req.params.reqId);
  const project = await loadProjectIfAllowed(projectId, req.user, res);
  if (!project) return;

  const existingRows = await query(
    'SELECT * FROM requirements WHERE id = ? AND project_id = ?',
    [reqId, projectId],
  );
  const existing = existingRows[0];
  if (!existing) return res.status(404).json({ error: 'Requirement not found.' });

  const {
    requirement_description = existing.requirement_description,
    classification = existing.classification,
    original_evidence = existing.original_evidence,
    requirement_type = existing.requirement_type,
    priority = existing.priority,
    is_important = existing.is_important,
    confirmation_status = existing.confirmation_status,
  } = req.body || {};

  if (req.user.role !== 'customer' && req.body?.confirmation_status !== undefined) {
    return res.status(403).json({ error: 'Only customers may confirm requirements.' });
  }
  const modified = existing.requirement_description !== requirement_description ||
    existing.classification !== classification || existing.priority !== priority ||
    existing.requirement_type !== requirement_type || existing.original_evidence !== original_evidence ||
    Boolean(existing.is_important) !== Boolean(is_important);

  // Code check: verify evidence verbatim against original_request if provided
  const quoteVerified = original_evidence
    ? quoteExistsInText(original_evidence, project.original_request)
    : false;

  await withTransaction(async (conn) => {
    await conn.execute(
      `UPDATE requirements
       SET requirement_description = ?, classification = ?, original_evidence = ?,
           quote_verified = ?, requirement_type = ?, priority = ?, is_important = ?,
           confirmation_status = ?, version = version + 1
       WHERE id = ? AND project_id = ?`,
      [
        String(requirement_description).trim(),
        classification,
        String(original_evidence || '').trim(),
        quoteVerified ? 1 : 0,
        requirement_type,
        priority,
        is_important ? 1 : 0,
        modified ? 'pending' : confirmation_status,
        reqId,
        projectId,
      ],
    );

    const changedText = modified || (existing.confirmation_status === 'customer_confirmed' &&
      confirmation_status !== 'customer_confirmed');

    // Change management: if an approved SRS exists and a requirement changed, mark SRS outdated & require renewed confirmation
    if (changedText && (project.current_status === 'srs_generated' || project.customer_confirmed_all)) {
      await resetApproval(conn, projectId);
    }

    await conn.execute(
      `INSERT INTO project_change_history
        (project_id, changed_by, change_type, change_description, impact_note, previous_value, new_value)
       VALUES (?, ?, 'requirement_updated', ?, ?, ?, ?)`,
      [
        projectId,
        req.user.id,
        `Updated ${existing.requirement_code}`,
        changedText && project.current_status === 'srs_generated'
          ? 'Existing SRS marked outdated — renewed confirmation required.'
          : null,
        `${existing.classification}: ${existing.requirement_description}`,
        `${classification}: ${requirement_description}`,
      ],
    );
  });

  // Recompute completeness score
  const allReqs = await query('SELECT * FROM requirements WHERE project_id = ?', [projectId]);
  const imp = allReqs.filter((r) => Boolean(r.is_important));
  const resolved = imp.filter((r) => ['confirmed', 'excluded', 'not_applicable'].includes(r.classification));
  const score = imp.length ? Math.round((resolved.length / imp.length) * 100) : 0;
  await query('UPDATE projects SET completeness_score = ? WHERE id = ?', [score, projectId]);

  return res.json({ ok: true, quote_verified: quoteVerified, completeness_score: score });
});

// POST /api/projects/:id/requirements — Add new requirement manually
router.post('/:id/requirements', requireAuth, async (req, res) => {
  if (!ensureDb(res)) return;
  const projectId = Number(req.params.id);
  const project = await loadProjectIfAllowed(projectId, req.user, res);
  if (!project) return;

  const { requirement_description, classification = 'unclear', original_evidence = '', slot = 'features', requirement_type = 'functional', priority = 'Must', is_important = true } = req.body || {};
  if (!requirement_description || !String(requirement_description).trim()) {
    return res.status(400).json({ error: 'Requirement description is required.' });
  }

  const countRows = await query(
    'SELECT MAX(CAST(SUBSTRING(requirement_code, 4) AS UNSIGNED)) AS cnt FROM requirements WHERE project_id = ?',
    [projectId],
  );
  const code = `BR-${String(Number(countRows[0]?.cnt || 0) + 1).padStart(3, '0')}`;
  const quoteVerified = original_evidence ? quoteExistsInText(original_evidence, project.original_request) : false;

  const insert = await withTransaction(async (conn) => {
    await resetApproval(conn, projectId);
    const [created] = await conn.execute(
      `INSERT INTO requirements
        (project_id, requirement_code, slot, requirement_type, requirement_description, classification, original_evidence, quote_verified, source_origin, priority, is_important, confirmation_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'manual', ?, ?, 'pending')`,
      [
        projectId,
        code,
        slot,
        requirement_type,
        String(requirement_description).trim(),
        classification,
        String(original_evidence || '').trim(),
        quoteVerified ? 1 : 0,
        priority,
        is_important ? 1 : 0,
      ],
    );
    await conn.execute(
      `INSERT INTO project_change_history (project_id, changed_by, change_type, change_description, new_value)
       VALUES (?, ?, 'requirement_added', ?, ?)`,
      [projectId, req.user.id, `Added ${code}`, String(requirement_description).trim()],
    );
    return created;
  });
  return res.status(201).json({ id: insert.insertId, requirement_code: code, quote_verified: quoteVerified });
});

// DELETE /api/projects/:id/requirements/:reqId
router.delete('/:id/requirements/:reqId', requireAuth, requireRole('developer'), async (req, res) => {
  if (!ensureDb(res)) return;
  const projectId = Number(req.params.id);
  const project = await loadProjectIfAllowed(projectId, req.user, res);
  if (!project) return;
  await withTransaction(async (conn) => {
    const [result] = await conn.execute('DELETE FROM requirements WHERE id = ? AND project_id = ?', [Number(req.params.reqId), projectId]);
    if (result.affectedRows) await resetApproval(conn, projectId);
  });
  return res.json({ ok: true });
});

// POST /api/projects/:id/questions — Developer adds a clarification question
router.post('/:id/questions', requireAuth, requireRole('developer'), async (req, res) => {
  if (!ensureDb(res)) return;
  const projectId = Number(req.params.id);
  const { question_text, requirement_id = null, settles_label = 'Scope', priority = 5, is_important = true } = req.body || {};
  if (!question_text || !String(question_text).trim()) {
    return res.status(400).json({ error: 'Question text is required.' });
  }
  const insert = await query(
    `INSERT INTO clarification_questions (project_id, requirement_id, question_text, settles_label, priority, is_important, sent_to_customer, question_status)
     VALUES (?, ?, ?, ?, ?, ?, 1, 'open')`,
    [projectId, requirement_id, String(question_text).trim(), settles_label, Number(priority) || 5, is_important ? 1 : 0],
  );
  await query(`UPDATE projects SET current_status = 'clarifying' WHERE id = ? AND current_status = 'analysed'`, [projectId]);
  return res.status(201).json({ id: insert.insertId });
});

// POST /api/projects/:id/questions/:qId/responses — Customer answers a clarification question
router.post('/:id/questions/:qId/responses', requireAuth, requireRole('customer'), async (req, res) => {
  if (!ensureDb(res)) return;
  const projectId = Number(req.params.id);
  const qId = Number(req.params.qId);
  const project = await loadProjectIfAllowed(projectId, req.user, res);
  if (!project) return;

  const responseText = String(req.body?.response_text || '').trim();
  if (!responseText) {
    return res.status(400).json({ error: 'Response text cannot be empty.' });
  }

  const qRows = await query('SELECT * FROM clarification_questions WHERE id = ? AND project_id = ?', [qId, projectId]);
  const question = qRows[0];
  if (!question) return res.status(404).json({ error: 'Question not found.' });

  await withTransaction(async (conn) => {
    await conn.execute(
      `INSERT INTO clarification_responses (question_id, customer_id, response_text) VALUES (?, ?, ?)`,
      [qId, req.user.id, responseText],
    );
    await conn.execute(
      `UPDATE clarification_questions SET question_status = 'answered' WHERE id = ?`,
      [qId],
    );
    // If linked to an unclear/missing requirement, move it to confirmed (pending review) and attach reply source
    if (question.requirement_id) {
      const [reqRows] = await conn.execute('SELECT * FROM requirements WHERE id = ? AND project_id = ?', [question.requirement_id, projectId]);
      const linked = reqRows[0];
      if (linked && (linked.classification === 'missing' || linked.classification === 'unclear')) {
        await resetApproval(conn, projectId);
        await conn.execute(
          `UPDATE requirements
           SET classification = 'confirmed',
               requirement_description = ?,
               source_origin = 'request_and_reply',
               confirmation_status = 'pending'
           WHERE id = ?`,
          [`${linked.requirement_description.replace(/^"|"$/g, '')} — ${responseText}`, linked.id],
        );
      }
    }
    await conn.execute(
      `UPDATE projects SET current_status = 'clarifying' WHERE id = ? AND current_status IN ('submitted', 'analysed')`,
      [projectId],
    );
    await conn.execute(
      `INSERT INTO project_change_history (project_id, changed_by, change_type, change_description, new_value)
       VALUES (?, ?, 'customer_reply', ?, ?)`,
      [projectId, req.user.id, `Answered question #${qId}`, responseText.slice(0, 250)],
    );
  });

  // Update completeness score
  const allReqs = await query('SELECT * FROM requirements WHERE project_id = ?', [projectId]);
  const imp = allReqs.filter((r) => Boolean(r.is_important));
  const resolved = imp.filter((r) => ['confirmed', 'excluded', 'not_applicable'].includes(r.classification));
  const score = imp.length ? Math.round((resolved.length / imp.length) * 100) : 0;
  await query('UPDATE projects SET completeness_score = ? WHERE id = ?', [score, projectId]);

  return res.status(201).json({ ok: true, completeness_score: score });
});

// POST /api/projects/:id/confirm-all — Explicit customer confirmation of reviewed requirements
router.post('/:id/confirm-all', requireAuth, requireRole('customer'), async (req, res) => {
  if (!ensureDb(res)) return;
  const projectId = Number(req.params.id);
  const project = await loadProjectIfAllowed(projectId, req.user, res);
  if (!project) return;

  const requirements = await query('SELECT * FROM requirements WHERE project_id = ?', [projectId]);
  const unresolvedImportant = requirements.filter(
    (r) => Boolean(r.is_important) && (r.classification === 'missing' || r.classification === 'unclear'),
  );
  if (unresolvedImportant.length > 0) {
    return res.status(409).json({
      error: `Cannot confirm yet: ${unresolvedImportant.length} important requirement(s) are still Unclear or Missing.`,
      blockers: unresolvedImportant.map((r) => ({ code: r.requirement_code, description: r.requirement_description })),
    });
  }

  await withTransaction(async (conn) => {
    await conn.execute(
      `UPDATE requirements SET confirmation_status = 'customer_confirmed'
       WHERE project_id = ? AND classification IN ('confirmed', 'excluded', 'not_applicable')`,
      [projectId],
    );
    await conn.execute(
      `UPDATE projects SET customer_confirmed_all = 1, customer_confirmed_at = NOW(), current_status = 'confirmed'
       WHERE id = ?`,
      [projectId],
    );
    await conn.execute(
      `UPDATE deliverables SET agreement_status = 'agreed' WHERE project_id = ?`,
      [projectId],
    );
    await conn.execute(
      `INSERT INTO project_change_history (project_id, changed_by, change_type, change_description)
       VALUES (?, ?, 'customer_confirmation', 'Customer explicitly confirmed all important requirements.')`,
      [projectId, req.user.id],
    );
  });

  return res.json({ ok: true, current_status: 'confirmed' });
});

// PATCH /api/projects/:id/deliverables/:delId
router.patch('/:id/deliverables/:delId', requireAuth, async (req, res) => {
  if (!ensureDb(res)) return;
  const projectId = Number(req.params.id);
  const project = await loadProjectIfAllowed(projectId, req.user, res);
  if (!project) return;
  const { status, agreement_status, definition_of_done } = req.body || {};
  await query(
    `UPDATE deliverables
     SET status = COALESCE(?, status),
         agreement_status = COALESCE(?, agreement_status),
         definition_of_done = COALESCE(?, definition_of_done)
     WHERE id = ? AND project_id = ?`,
    [status || null, agreement_status || null, definition_of_done || null, Number(req.params.delId), projectId],
  );
  return res.json({ ok: true });
});

// PUT /api/projects/:id/brief — Save edited project brief
router.put('/:id/brief', requireAuth, async (req, res) => {
  if (!ensureDb(res)) return;
  const projectId = Number(req.params.id);
  const project = await loadProjectIfAllowed(projectId, req.user, res);
  if (!project) return;
  const content = String(req.body?.content || '').trim();
  if (!content) return res.status(400).json({ error: 'Brief content cannot be empty.' });
  const verRows = await query('SELECT COALESCE(MAX(version), 0) AS max_ver FROM project_briefs WHERE project_id = ?', [projectId]);
  const nextVer = Number(verRows[0]?.max_ver || 0) + 1;
  await query(
    `INSERT INTO project_briefs (project_id, content, summary, version, updated_by)
     VALUES (?, ?, ?, ?, ?)`,
    [projectId, content, req.body?.summary || '', nextVer, req.user.id],
  );
  return res.json({ ok: true, version: nextVer });
});

// POST /api/projects/:id/srs/generate — STRICTLY Functional & Non-Functional Requirements only!
router.post('/:id/srs/generate', requireAuth, requireRole('developer'), async (req, res) => {
  if (!ensureDb(res)) return;
  const projectId = Number(req.params.id);
  const project = await loadProjectIfAllowed(projectId, req.user, res);
  if (!project) return;

  const requirements = await query('SELECT * FROM requirements WHERE project_id = ? ORDER BY id ASC', [projectId]);
  const readiness = computeSrsReadiness(project, requirements);
  if (!readiness.ready) {
    return res.status(409).json({
      error: 'SRS generation blocked until all important requirements are resolved and confirmed by the customer.',
      blockers: readiness.blockers,
    });
  }

  const confirmed = requirements.filter((r) => r.classification === 'confirmed');
  const functionalRequirements = [];
  const nonFunctionalRequirements = [];

  for (const r of confirmed) {
    const entry = {
      id: r.requirement_type === 'non_functional'
        ? `NFR-${String(nonFunctionalRequirements.length + 1).padStart(3, '0')}`
        : `FR-${String(functionalRequirements.length + 1).padStart(3, '0')}`,
      requirement_code: r.requirement_code,
      statement: r.requirement_description,
      evidence: r.original_evidence || (r.source_origin === 'reply' ? 'Confirmed client clarification reply' : 'Confirmed client brief'),
      source: r.source_origin,
      status: 'Confirmed',
    };
    if (r.requirement_type === 'non_functional') {
      nonFunctionalRequirements.push(entry);
    } else if (r.requirement_type === 'functional' || r.requirement_type === 'general') {
      functionalRequirements.push(entry);
    }
  }

  const umlBundle = generateUmlDiagrams({
    sourceText: project.original_request,
    items: requirements,
    projectTypeHint: project.category || 'auto',
  });

  const verRows = await query('SELECT COALESCE(MAX(version), 0) AS max_ver FROM srs_documents WHERE project_id = ?', [projectId]);
  const nextVer = Number(verRows[0]?.max_ver || 0) + 1;

  let insert;
  try {
    insert = await query(
      `INSERT INTO srs_documents
        (project_id, version, functional_requirements, non_functional_requirements, uml_diagrams, approval_status, generated_by)
       VALUES (?, ?, ?, ?, ?, 'approved', ?)`,
      [
        projectId,
        nextVer,
        JSON.stringify(functionalRequirements),
        JSON.stringify(nonFunctionalRequirements),
        JSON.stringify(umlBundle.diagrams),
        req.user.id,
      ],
    );
  } catch {
    // Fallback if older MySQL table lacks uml_diagrams column
    insert = await query(
      `INSERT INTO srs_documents
        (project_id, version, functional_requirements, non_functional_requirements, approval_status, generated_by)
       VALUES (?, ?, ?, ?, 'approved', ?)`,
      [
        projectId,
        nextVer,
        JSON.stringify(functionalRequirements),
        JSON.stringify(nonFunctionalRequirements),
        req.user.id,
      ],
    );
  }
  await query(`UPDATE projects SET current_status = 'srs_generated' WHERE id = ?`, [projectId]);
  await query(
    `INSERT INTO project_change_history (project_id, changed_by, change_type, change_description)
     VALUES (?, ?, 'srs_generated', ?)`,
    [projectId, req.user.id, `Generated SRS v${nextVer} (FR: ${functionalRequirements.length}, NFR: ${nonFunctionalRequirements.length}, UML: ${umlBundle.diagrams.length})`],
  );

  return res.status(201).json({
    id: insert.insertId,
    version: nextVer,
    functional_requirements: functionalRequirements,
    non_functional_requirements: nonFunctionalRequirements,
    uml_diagrams: umlBundle.diagrams,
  });
});

// PUT /api/projects/:id/srs/:srsId — Save edited FR & NFR lists
router.put('/:id/srs/:srsId', requireAuth, requireRole('developer'), async (req, res) => {
  if (!ensureDb(res)) return;
  const projectId = Number(req.params.id);
  const srsId = Number(req.params.srsId);
  const { functional_requirements, non_functional_requirements } = req.body || {};
  if (!Array.isArray(functional_requirements) || !Array.isArray(non_functional_requirements)) {
    return res.status(400).json({ error: 'Both functional_requirements and non_functional_requirements must be arrays.' });
  }
  await query(
    `UPDATE srs_documents SET functional_requirements = ?, non_functional_requirements = ?
     WHERE id = ? AND project_id = ?`,
    [JSON.stringify(functional_requirements), JSON.stringify(non_functional_requirements), srsId, projectId],
  );
  return res.json({ ok: true });
});

// GET /api/projects/:id/srs/:srsId/export?format=docx|pdf
router.get('/:id/srs/:srsId/export', requireAuth, async (req, res) => {
  if (!ensureDb(res)) return;
  const projectId = Number(req.params.id);
  const srsId = Number(req.params.srsId);
  const format = String(req.query.format || 'pdf').toLowerCase();

  const project = await loadProjectIfAllowed(projectId, req.user, res);
  if (!project) return;

  const rows = await query('SELECT * FROM srs_documents WHERE id = ? AND project_id = ?', [srsId, projectId]);
  const srs = rows[0];
  if (!srs) return res.status(404).json({ error: 'SRS document not found.' });

  const requirements = await query('SELECT * FROM requirements WHERE project_id = ? ORDER BY id ASC', [projectId]);
  const storedUml = parseJsonField(srs.uml_diagrams, null);
  const umlBundle = storedUml && Array.isArray(storedUml) && storedUml.length > 0
    ? { diagrams: storedUml, domain: { label: project.category } }
    : generateUmlDiagrams({
        sourceText: project.original_request,
        items: requirements,
        projectTypeHint: project.category || 'auto',
      });

  const payload = {
    projectName: project.project_name,
    domainLabel: umlBundle.domain?.label || '',
    version: srs.version,
    generatedAt: srs.generated_at,
    functionalRequirements: parseJsonField(srs.functional_requirements, []),
    nonFunctionalRequirements: parseJsonField(srs.non_functional_requirements, []),
    umlDiagrams: umlBundle.diagrams || [],
  };

  const safeSlug = project.project_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'briefready';

  try {
    const { generateSrsDocxBuffer, generateSrsMarkdown, generateSrsPdfBuffer } =
      await import('../srsExporter.js');
    if (format === 'md' || format === 'markdown') {
      const md = generateSrsMarkdown(payload);
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeSlug}-SRS-v${srs.version}.md"`);
      return res.send(md);
    }
    if (format === 'docx') {
      const buf = await generateSrsDocxBuffer(payload);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      res.setHeader('Content-Disposition', `attachment; filename="${safeSlug}-SRS-v${srs.version}.docx"`);
      return res.send(buf);
    }
    const pdfBuf = await generateSrsPdfBuffer(payload);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeSlug}-SRS-v${srs.version}.pdf"`);
    return res.send(pdfBuf);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to export SRS document.' });
  }
});

export default router;
