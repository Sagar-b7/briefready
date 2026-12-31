import test from 'node:test';
import assert from 'node:assert/strict';
import { createReadiness } from '../src/utils/readiness.js';

const flush = () => new Promise(resolve => setImmediate(resolve));
const healthy = () => Response.json({ ok: true });

function setup(t, handler) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
  const fetch = t.mock.method(globalThis, 'fetch', handler);
  return { api: createReadiness('/api/health'), fetch, controller: new AbortController() };
}

test('startup and first submission share one probe, then recheck after idle', async t => {
  const { api, fetch, controller } = setup(t, healthy);
  await Promise.all([api.check(), api.wait(controller.signal)]);
  await api.check();
  assert.equal(fetch.mock.callCount(), 1);
  t.mock.timers.tick(31000);
  await api.check();
  assert.equal(fetch.mock.callCount(), 2);
});

test('recovers from network failure, startup HTML and 503 using only health checks', async t => {
  const responses = [
    () => { throw new TypeError('offline'); },
    () => new Response('starting'),
    () => new Response('', { status: 503 }),
    healthy,
  ];
  const { api, fetch, controller } = setup(t, () => responses.shift()());
  const ready = api.wait(controller.signal);
  for (let i = 0; i < 3; i++) {
    await flush();
    t.mock.timers.tick(5000);
  }
  assert.equal((await ready).ok, true);
  assert.equal(fetch.mock.callCount(), 4);
  for (const { arguments: [url, opts] } of fetch.mock.calls) {
    assert.equal(url, '/api/health');
    assert.equal(opts.method ?? 'GET', 'GET');
  }
});

test('hung probes stop after 90 seconds and a manual retry can recover', async t => {
  const { api, fetch, controller } = setup(t, (_, { signal }) =>
    new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason))));
  const failed = assert.rejects(api.wait(controller.signal), /taking longer/);
  for (let i = 0; i < 18; i++) {
    t.mock.timers.tick(5000);
    await flush();
    t.mock.timers.tick(0);
    await flush();
  }
  await failed;
  assert.equal(fetch.mock.callCount(), 18);
  fetch.mock.mockImplementation(healthy);
  assert.equal((await api.wait(controller.signal)).ok, true);
});

test('leaving the page cancels pending analysis', async t => {
  const { api, controller } = setup(t, healthy);
  const ready = api.wait(controller.signal);
  controller.abort();
  await assert.rejects(ready, { name: 'AbortError' });
});
