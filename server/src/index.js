import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import 'express-async-errors';
import cors from 'cors';
import { config, getPublicEngineInfo } from './config.js';
import { testDbConnection } from './db.js';
import authRoutes from './routes/authRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const app = express();
app.disable('x-powered-by');
if (process.env.RENDER === 'true') app.set('trust proxy', 1);

app.use(
  cors({
    origin: config.clientOrigins,
  }),
);
app.use(express.json({ limit: '12mb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', publicRoutes);

// Also expose root proposal endpoint names (/analyse, /apply-answers, /specification)
app.use('/', publicRoutes);

// Serve built React app in production
if (fs.existsSync(config.clientDistPath)) {
  app.use(express.static(config.clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(config.clientDistPath, 'index.html'));
  });
}

app.use((err, _req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status === 413 ? 413 : err.status === 400 ? 400 : 500;
  console.error('[BriefReady] Request error', err.code || err.name);
  res.status(status).json({ error: status === 500 ? 'Server error. Please try again.' : 'Check request size and JSON.' });
});

function start() {
  const engine = getPublicEngineInfo();

  app.listen(config.port, '0.0.0.0', async () => {
    console.log(`[BriefReady] Server listening on http://localhost:${config.port}`);
    console.log(`[BriefReady] Analysis engine: ${engine.mode} (${engine.model})`);
    // The public analysis engine can serve requests while TiDB connects.
    const dbStatus = await testDbConnection();
    if (dbStatus.connected) {
      console.log(`[BriefReady] MySQL connected: ${config.db.host}:${config.db.port}/${config.db.database}`);
    } else {
      console.log(`[BriefReady] MySQL NOT connected (${dbStatus.error}).`);
      console.log('[BriefReady] Public /try flow works immediately; accounts, projects & portfolio require MySQL.');
    }
  });
}

start();
