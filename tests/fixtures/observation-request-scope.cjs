// Experimental generation-owned request scope. Not loaded by the production bundle.
function createRequestScope({
  timeoutMs = 12000,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
} = {}) {
  const active = new Set();
  let closed = false;

  async function run(task) {
    if (closed) throw new DOMException('Request scope closed', 'AbortError');
    const controller = new AbortController();
    active.add(controller);
    let timer;
    try {
      timer = setTimer(() => controller.abort(), timeoutMs);
      return await task(controller.signal);
    } finally {
      if (timer !== undefined) clearTimer(timer);
      active.delete(controller);
    }
  }

  function cancel() {
    closed = true;
    for (const controller of active) controller.abort();
  }

  return {
    run,
    cancel,
    get activeCount() {
      return active.size;
    },
  };
}

module.exports = { createRequestScope };
