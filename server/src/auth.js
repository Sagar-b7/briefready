import jwt from 'jsonwebtoken';
import { config } from './config.js';

export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      full_name: user.full_name,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn },
  );
}

export function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader.match(/(?:^|;\s*)br_token=([^;]+)/);
  if (match) return decodeURIComponent(match[1]);
  return null;
}

export function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({
      error: 'Authentication required. Please log in.',
      code: 'AUTH_REQUIRED',
    });
  }
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = {
      id: Number(decoded.sub),
      email: decoded.email,
      role: decoded.role,
      full_name: decoded.full_name,
    };
    next();
  } catch {
    return res.status(401).json({
      error: 'Your session has expired or is invalid. Please log in again.',
      code: 'INVALID_TOKEN',
    });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'You do not have permission to access this resource.',
        code: 'FORBIDDEN',
      });
    }
    next();
  };
}

export function createRateLimiter({ max = config.rateLimitMax, windowMs = config.rateLimitWindowMs } = {}) {
  const hitsByKey = new Map();
  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const key = `${ip}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    const start = now - windowMs;
    const list = (hitsByKey.get(key) || []).filter((ts) => ts > start);
    if (list.length >= max) {
      return res.status(429).json({
        error: 'Too many requests in a short time. Please wait a minute and try again.',
        code: 'RATE_LIMITED',
      });
    }
    list.push(now);
    hitsByKey.set(key, list);
    next();
  };
}
