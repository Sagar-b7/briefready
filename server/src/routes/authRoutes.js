import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query, getDbStatus } from '../db.js';
import { createRateLimiter, requireAuth, signToken } from '../auth.js';

const router = express.Router();
const authLimiter = createRateLimiter({ max: 20, windowMs: 60_000 });

const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(150),
  email: z.string().trim().email('Enter a valid email address').max(191),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  confirm_password: z.string(),
  phone: z.string().trim().max(40).optional().default(''),
}).refine((data) => data.password === data.confirm_password, {
  message: 'Passwords do not match',
  path: ['confirm_password'],
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

function ensureDb(res) {
  if (!getDbStatus().connected) {
    res.status(503).json({
      error: 'MySQL database is not connected. Configure DB_* variables in .env, start MySQL, and run npm run db:init.',
      code: 'DB_DISCONNECTED',
    });
    return false;
  }
  return true;
}

// POST /api/auth/register — Customer registration ONLY (never allows public developer registration)
router.post('/register', authLimiter, async (req, res) => {
  if (!ensureDb(res)) return;

  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid registration data',
      issues: parsed.error.issues,
    });
  }

  const email = parsed.data.email.toLowerCase();
  try {
    const existing = await query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({
        error: 'An account with this email already exists. Please log in instead.',
        code: 'EMAIL_EXISTS',
      });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const result = await query(
      `INSERT INTO users (full_name, email, password_hash, phone, role)
       VALUES (?, ?, ?, ?, 'customer')`,
      [parsed.data.full_name, email, passwordHash, parsed.data.phone || null],
    );

    const user = {
      id: result.insertId,
      full_name: parsed.data.full_name,
      email,
      phone: parsed.data.phone || null,
      role: 'customer',
    };

    const token = signToken(user);
    return res.status(201).json({
      message: 'Account created successfully.',
      token,
      user,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Could not register account. Please try again.' });
  }
});

// POST /api/auth/login — Customer login
router.post('/login', authLimiter, async (req, res) => {
  if (!ensureDb(res)) return;

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' });
  }

  const email = parsed.data.email.toLowerCase();
  try {
    const rows = await query(
      'SELECT id, full_name, email, phone, role, password_hash FROM users WHERE email = ?',
      [email],
    );
    const userRow = rows[0];
    if (!userRow || !(await bcrypt.compare(parsed.data.password, userRow.password_hash))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (userRow.role !== 'customer') {
      return res.status(403).json({
        error: 'This account is a developer account. Please use the Developer Login tab.',
        code: 'USE_DEVELOPER_LOGIN',
      });
    }

    const user = {
      id: userRow.id,
      full_name: userRow.full_name,
      email: userRow.email,
      phone: userRow.phone,
      role: userRow.role,
    };
    const token = signToken(user);
    return res.json({ token, user });
  } catch {
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

// POST /api/auth/developer-login — Separate developer / owner login
router.post('/developer-login', authLimiter, async (req, res) => {
  if (!ensureDb(res)) return;

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' });
  }

  const email = parsed.data.email.toLowerCase();
  try {
    const rows = await query(
      'SELECT id, full_name, email, phone, role, password_hash FROM users WHERE email = ?',
      [email],
    );
    const userRow = rows[0];
    if (!userRow || !(await bcrypt.compare(parsed.data.password, userRow.password_hash))) {
      return res.status(401).json({ error: 'Invalid developer email or password.' });
    }
    if (userRow.role !== 'developer') {
      return res.status(403).json({
        error: 'This account does not have developer access. Please use Customer Login.',
        code: 'NOT_DEVELOPER',
      });
    }

    const user = {
      id: userRow.id,
      full_name: userRow.full_name,
      email: userRow.email,
      phone: userRow.phone,
      role: userRow.role,
    };
    const token = signToken(user);
    return res.json({ token, user });
  } catch {
    return res.status(500).json({ error: 'Developer login failed. Please try again.' });
  }
});

router.post('/logout', (_req, res) => {
  res.clearCookie('br_token');
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const rows = await query(
      'SELECT id, full_name, email, phone, role, created_at FROM users WHERE id = ?',
      [req.user.id],
    );
    if (!rows[0]) return res.status(404).json({ error: 'Account not found.' });
    return res.json({ user: rows[0] });
  } catch {
    return res.status(500).json({ error: 'Could not load current user.' });
  }
});

export default router;
