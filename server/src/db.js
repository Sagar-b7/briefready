import mysql from 'mysql2/promise';
import { config } from './config.js';

let pool = null;

let dbConnected = false;

export function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      ...config.db,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      namedPlaceholders: false,
    });
  }
  return pool;
}

export async function testDbConnection() {
  try {
    const p = getPool();
    await p.query('SELECT id FROM users LIMIT 0');
    dbConnected = true;
    return { connected: true, error: null };
  } catch (err) {
    dbConnected = false;
    const lastDbError = err.message || String(err);
    return { connected: false, error: lastDbError };
  }
}

export function getDbStatus() {
  return {
    connected: dbConnected,
  };
}

export async function query(sql, params = []) {
  const p = getPool();
  const [rows] = await p.execute(sql, params);
  return rows;
}

export async function withTransaction(fn) {
  const p = getPool();
  const conn = await p.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
