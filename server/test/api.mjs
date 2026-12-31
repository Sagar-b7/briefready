// Run only against a disposable local database after db:init and db:seed.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { config } from '../src/config.js';
import { WORKED_EXAMPLE_REQUEST } from '../src/samples.js';

assert.match(config.db.host, /^(localhost|127\.0\.0\.1)$/);
assert.match(config.db.database, /_test$/);
assert.ok(config.devSeed.email && config.devSeed.password, 'Seed a test developer first');
const origin = 'http://localhost:5173';
const base = 'http://127.0.0.1:3099/api';
const server = spawn(process.execPath, ['src/index.js'], {
  cwd: new URL('../', import.meta.url),
  env: { ...process.env, PORT: '3099', CLIENT_ORIGIN: origin, LLM_PROVIDER: 'local' },
  stdio: ['ignore', 'pipe', 'inherit'],
});
async function api(path, method = 'GET', body, token, expected = 200) {
  const response = await fetch(base + path, {
    method, headers: { Origin: origin, 'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: JSON.stringify(body),
  });
  assert.equal(response.headers.get('access-control-allow-origin'), origin);
  assert.equal(response.status, expected, method + ' ' + path + ' returned ' + response.status);
  if (path.includes('/export?')) return Buffer.from(await response.arrayBuffer());
  return response.json();
}
async function register() {
  const password = randomUUID();
  const email = randomUUID() + '@example.test';
  const account = await api('/auth/register', 'POST',
    { full_name: 'Test Customer', email, password, confirm_password: password }, null, 201);
  assert.equal(account.user.role, 'customer');
  return (await api('/auth/login', 'POST', { email, password })).token;
}

try {
  await once(server.stdout, 'data', { signal: AbortSignal.timeout(20000) });
  const analysis = await api('/health?scope=analysis');
  assert.equal(analysis.ok, true);
  assert.equal(analysis.engine.provider, 'local');
  assert.equal('database' in analysis, false);
  const health = await api('/health');
  assert.equal(health.database.connected, true);
  const draft = await api('/analyse', 'POST', { text: WORKED_EXAMPLE_REQUEST });
  assert.ok(draft.items.length && draft.questions.length);
  assert.ok(draft.items.every(i => i.status !== 'confirmed' || i.quoteVerified));
  await api('/analyse', 'POST', { text: '' }, null, 400);
  await api('/projects', 'GET', undefined, null, 401);
  const customer = await register();
  const other = await register();
  const dev = (await api('/auth/developer-login', 'POST', {
    email: config.devSeed.email, password: config.devSeed.password,
  })).token;
  await api('/admin/customers', 'GET', undefined, customer, 403);
  await api('/admin/customers', 'GET', undefined, dev);
  const created = await api('/projects', 'POST', {
    project_name: 'Clothing shop', original_request: WORKED_EXAMPLE_REQUEST,
  }, customer, 201);
  const path = '/projects/' + created.id;
  await api(path, 'GET', undefined, other, 403);
  const project = await api(path, 'GET', undefined, dev);
  assert.equal(project.project.original_request, WORKED_EXAMPLE_REQUEST);
  assert.ok(project.latestBrief.content);
  await api(path + '/confirm-all', 'POST', {}, dev, 403);
  await api(path + '/confirm-all', 'POST', {}, customer, 409);
  await api(path + '/srs/generate', 'POST', {}, dev, 409);
  await api(path + '/requirements/' + project.requirements[0].id, 'PATCH',
    { confirmation_status: 'customer_confirmed' }, dev, 403);
  for (const item of project.requirements) {
    if (['missing', 'unclear'].includes(item.classification)) {
      await api(path + '/requirements/' + item.id, 'PATCH', { classification: 'excluded' }, customer);
    }
  }
  await api(path + '/confirm-all', 'POST', {}, customer);
  await api(path + '/srs/generate', 'POST', {}, customer, 403);
  const doc = await api(path + '/srs/generate', 'POST', {}, dev, 201);
  assert.equal(doc.version, 1);
  for (const [format, signature] of [['pdf', '%PDF'], ['docx', 'PK'], ['md', '#']]) {
    const buf = await api(path + '/srs/' + doc.id + '/export?format=' + format, 'GET', undefined, customer);
    assert.ok(buf.length > 60 && buf.toString('utf8', 0, signature.length) === signature, format);
  }
  await api(path + '/requirements', 'POST', { requirement_description: 'Review the returns policy' }, dev, 201);
  const updated = await api(path, 'GET', undefined, customer);
  assert.equal(updated.latestSrs.approval_status, 'outdated');
  assert.equal(updated.readiness.ready, false);
  console.log('PASS  API, customer isolation, approvals, versioning and all three export formats');
} finally {
  server.kill();
}
