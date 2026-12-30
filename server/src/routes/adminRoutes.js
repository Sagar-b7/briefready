import express from 'express';
import { z } from 'zod';
import { getDbStatus, query } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';

const router = express.Router();

// Every admin route requires developer role verified on the backend
router.use(requireAuth, requireRole('developer'));

function ensureDb(res) {
  if (!getDbStatus().connected) {
    res.status(503).json({ error: 'MySQL database is not connected.', code: 'DB_DISCONNECTED' });
    return false;
  }
  return true;
}

router.get('/customers', async (_req, res) => {
  if (!ensureDb(res)) return;
  const rows = await query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.created_at,
            (SELECT COUNT(*) FROM projects p WHERE p.customer_id = u.id) AS project_count
     FROM users u
     WHERE u.role = 'customer'
     ORDER BY u.created_at DESC`,
  );
  return res.json({ customers: rows });
});

router.get('/contact-messages', async (_req, res) => {
  if (!ensureDb(res)) return;
  const rows = await query('SELECT * FROM contact_messages ORDER BY created_at DESC');
  return res.json({ messages: rows });
});

router.patch('/contact-messages/:id', async (req, res) => {
  if (!ensureDb(res)) return;
  const status = req.body?.status;
  if (!['new', 'read', 'replied'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }
  await query('UPDATE contact_messages SET status = ? WHERE id = ?', [status, Number(req.params.id)]);
  return res.json({ ok: true });
});

// Portfolio CRUD
const portfolioSchema = z.object({
  title: z.string().trim().min(2).max(180),
  description: z.string().trim().min(5).max(2000),
  details: z.string().trim().max(4000).optional().default(''),
  image_path_or_url: z.string().trim().max(500).optional().default(''),
  project_url: z.string().trim().max(500).optional().default(''),
  technology_stack: z.string().trim().max(255).optional().default(''),
  is_sample_demo: z.boolean().optional().default(true),
  visibility: z.enum(['public', 'hidden']).optional().default('public'),
});

router.get('/portfolio', async (_req, res) => {
  if (!ensureDb(res)) return;
  const rows = await query('SELECT * FROM portfolio_projects ORDER BY created_at DESC');
  return res.json({ items: rows });
});

router.post('/portfolio', async (req, res) => {
  if (!ensureDb(res)) return;
  const parsed = portfolioSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid portfolio data' });
  }
  const d = parsed.data;
  const insert = await query(
    `INSERT INTO portfolio_projects
      (title, description, details, image_path_or_url, project_url, technology_stack, is_sample_demo, visibility)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [d.title, d.description, d.details, d.image_path_or_url, d.project_url, d.technology_stack, d.is_sample_demo ? 1 : 0, d.visibility],
  );
  return res.status(201).json({ id: insert.insertId });
});

router.put('/portfolio/:id', async (req, res) => {
  if (!ensureDb(res)) return;
  const parsed = portfolioSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid portfolio data' });
  }
  const d = parsed.data;
  await query(
    `UPDATE portfolio_projects
     SET title = ?, description = ?, details = ?, image_path_or_url = ?, project_url = ?,
         technology_stack = ?, is_sample_demo = ?, visibility = ?
     WHERE id = ?`,
    [d.title, d.description, d.details, d.image_path_or_url, d.project_url, d.technology_stack, d.is_sample_demo ? 1 : 0, d.visibility, Number(req.params.id)],
  );
  return res.json({ ok: true });
});

router.delete('/portfolio/:id', async (req, res) => {
  if (!ensureDb(res)) return;
  await query('DELETE FROM portfolio_projects WHERE id = ?', [Number(req.params.id)]);
  return res.json({ ok: true });
});

// Site settings / contact info
router.put('/settings', async (req, res) => {
  if (!ensureDb(res)) return;
  const allowedKeys = ['contact_email', 'contact_phone', 'contact_address', 'social_github', 'social_linkedin', 'organisation_note'];
  for (const key of allowedKeys) {
    if (req.body?.[key] !== undefined) {
      await query(
        `INSERT INTO site_settings (setting_key, setting_value)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [key, String(req.body[key] || '').trim()],
      );
    }
  }
  return res.json({ ok: true });
});

export default router;
