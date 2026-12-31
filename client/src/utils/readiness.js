const INTERVAL = 5000;
const MAX_WAIT = 90000;

// Share the page-load probe with the first submission. Never replay a POST.
export function createReadiness(url) {
  let pending;
  let lastHealth;
  let expires = 0;

  async function probe() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), INTERVAL);
    try {
      const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      if (!response.ok) return null;
      const data = await response.json();
      if (data?.ok !== true) return null;
      lastHealth = data;
      expires = Date.now() + 30000;
      return data;
    } catch {
      // A starting service may time out or serve HTML instead of JSON.
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  function check() {
    if (Date.now() < expires) return Promise.resolve(lastHealth);
    pending ??= probe().finally(() => { pending = null; });
    return pending;
  }

  async function wait(signal) {
    const deadline = Date.now() + MAX_WAIT;
    while (!signal.aborted && Date.now() < deadline) {
      const next = Math.min(deadline, Date.now() + INTERVAL);
      const health = await check();
      if (signal.aborted || Date.now() >= deadline) break;
      if (health) return health;
      await new Promise(resolve => setTimeout(resolve, Math.max(0, next - Date.now())));
    }
    signal.throwIfAborted();
    throw new Error('BriefReady is taking longer than expected. Your request is still here.');
  }

  return { check, wait, invalidate: () => { expires = 0; } };
}
