/* Load cognitive training only when its existing pane is opened. */
(() => {
  const pane = document.getElementById('memoryPane');
  if (!pane) return;
  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  status.className = 'muted';
  status.hidden = true;
  const message = document.createElement('span');
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'small';
  retry.textContent = '再試行';
  retry.hidden = true;
  status.append(message, retry);
  pane.prepend(status);
  const locked = Array.from(pane.children).filter((child) => child !== status && !child.inert);
  for (const child of locked) child.inert = true;

  let state = 'idle';
  const observer = new MutationObserver(() => {
    if (!pane.hidden && state === 'idle') load();
  });
  function load() {
    if (state !== 'idle' && state !== 'failed') return;
    state = 'loading';
    status.hidden = false;
    retry.hidden = true;
    pane.setAttribute('aria-busy', 'true');
    message.textContent = '認知訓練を読み込み中…';
    const script = document.createElement('script');
    script.src = 'memory.js?v=6.0-voice11';
    script.onload = () => {
      pane.removeAttribute('aria-busy');
      if (
        !document.getElementById('cognitiveLab') ||
        typeof document.getElementById('memStart')?.onclick !== 'function'
      ) {
        state = 'broken';
        message.textContent = '認知訓練の初期化に失敗しました。ページを再読み込みしてください。';
        observer.disconnect();
        return;
      }
      state = 'ready';
      status.hidden = true;
      for (const child of locked) child.inert = false;
      observer.disconnect();
    };
    script.onerror = () => {
      script.remove();
      state = 'failed';
      pane.removeAttribute('aria-busy');
      message.textContent = '認知訓練を読み込めませんでした。通信を確認してください。';
      retry.hidden = false;
    };
    document.head.append(script);
  }
  retry.onclick = load;
  observer.observe(pane, { attributes: true, attributeFilter: ['hidden'] });
  if (!pane.hidden) load();
})();
