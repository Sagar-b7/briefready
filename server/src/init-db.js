import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { config } from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(__dirname, '../sql/schema.sql');

async function initDb() {
  const sql = fs.readFileSync(schemaPath, 'utf8');
  const { database, ...options } = config.db;
  if (!/^[a-zA-Z0-9_]+$/.test(database)) throw new Error('Use letters, digits and underscores in DB_NAME.');
  const conn = await mysql.createConnection({
    ...options,
    ...(process.env.DB_CREATE === 'false' ? { database } : {}),
  });

  try {
    if (process.env.DB_CREATE !== 'false') {
      await conn.query('CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4', [database]);
      await conn.query('USE ??', [database]);
    }
    // This simple schema only contains CREATE TABLE statements.
    const ddl = sql.replace(/^\s*--.*$/gm, '');
    for (const statement of ddl.split(';').map(s => s.trim()).filter(Boolean)) {
      await conn.query(statement);
    }
    console.log(`[BriefReady DB] Schema initialized successfully in database "${config.db.database}".`);
  } finally {
    await conn.end();
  }
}

initDb().catch((err) => {
  console.error('[BriefReady DB] Failed to initialize schema:', err.message);
  process.exit(1);
});
