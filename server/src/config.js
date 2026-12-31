import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

if (process.env.NODE_ENV === 'production') {
  if ((process.env.JWT_SECRET || '').trim().length < 32) {
    throw new Error('Set JWT_SECRET to a new random value of at least 32 characters.');
  }
  if (!process.env.CLIENT_ORIGIN) throw new Error('Set CLIENT_ORIGIN to the production web origin.');
}

const rawProvider = (process.env.LLM_PROVIDER || '').trim().toLowerCase();
const apiKey = (process.env.LLM_API_KEY || '').trim();
const supportedProviders = new Set(['openai', 'gemini', 'anthropic']);
const liveEnabled = Boolean(apiKey && supportedProviders.has(rawProvider));

export const config = {
  port: Number(process.env.PORT || 3001),
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',').map(value => value.trim().replace(/\/+$/, '')).filter(Boolean),
  maxRequestChars: Number(process.env.MAX_REQUEST_CHARS || 6000),
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX || 30),
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000),
  jwtSecret: process.env.JWT_SECRET || 'briefready-dev-only-change-in-production-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'briefready',
    connectTimeout: 10000,
    ...(process.env.GITHUB_ACTIONS === 'true' && process.env.MYSQL_TEST_KEY_PATH
      ? { serverPublicKey: readFileSync(process.env.MYSQL_TEST_KEY_PATH, 'utf8') }
      : {}),
    ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: true, verifyIdentity: true } } : {}),
  },
  devSeed: {
    name: process.env.DEV_NAME || 'BriefReady Owner',
    email: process.env.DEV_EMAIL || '',
    password: process.env.DEV_PASSWORD || '',
  },
  llmTimeoutMs: Number(process.env.LLM_TIMEOUT_MS || 25_000),
  llmProvider: liveEnabled ? rawProvider : 'local',
  llmApiKey: apiKey,
  llmModel: (process.env.LLM_MODEL || '').trim(),
  isLiveModel: liveEnabled,
  clientDistPath: path.resolve(__dirname, '../../client/dist'),
};

export function defaultModelFor(provider) {
  switch (provider) {
    case 'openai':
      return 'gpt-4o-mini';
    case 'gemini':
      return 'gemini-2.0-flash';
    case 'anthropic':
      return 'claude-3-5-sonnet-latest';
    default:
      return 'BriefReady Local Extractor v1 (Demo Mode)';
  }
}

export function getPublicEngineInfo() {
  return {
    provider: config.llmProvider,
    mode: config.isLiveModel ? 'live-llm' : 'local-demo',
    model: config.isLiveModel
      ? config.llmModel || defaultModelFor(config.llmProvider)
      : defaultModelFor('local'),
    maxRequestChars: config.maxRequestChars,
    logsRequestText: false,
  };
}
