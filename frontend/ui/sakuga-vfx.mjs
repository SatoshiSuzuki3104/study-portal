// Optional, non-blocking decoration for the existing native controls.
const STORAGE_KEY = 'nexus.design.sakuga-vfx';
const BUTTON_SELECTOR =
  'button,input[type="button"],input[type="submit"],[role="button"],[role="tab"]';
const CHANGE_SELECTOR = 'input[type="checkbox"],input[type="radio"],input[type="range"],select';
const QUIET_MS = 140;

const footer = document.getElementById('designStudioFooter');
if (footer) initSakugaVfx(footer);

function initSakugaVfx(container) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = readPreference();
  let engine = null;
  let loading = null;
  let unavailable = false;
  let lastEffect = -Infinity;
  const animations = new Map();

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.id = 'nexusSakugaToggle';
  toggle.setAttribute('aria-label', 'Sakuga VFX');
  toggle.setAttribute('aria-describedby', 'nexusSakugaStatus');
  const status = document.createElement('span');
  status.id = 'nexusSakugaStatus';
  status.className = 'muted';
  status.setAttribute('role', 'status');
  container.append(toggle, status);

  function readPreference() {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'on';
    } catch {
      return false;
    }
  }

  function active() {
    return enabled && !motion.matches && !document.hidden && !unavailable;
  }

  function render() {
    toggle.textContent = 'Sakuga VFX：' + (enabled ? 'ON' : 'OFF');
    toggle.setAttribute('aria-pressed', String(enabled));
    status.textContent = !enabled
      ? '操作演出なし'
      : motion.matches
        ? '端末の動きを減らす設定を優先しています'
        : unavailable
          ? '演出を利用できません。OFF → ON で再試行できます。'
          : engine
            ? 'ボタン・選択操作にアニメ演出'
            : '演出を準備中…';
  }

  function clearEffects() {
    for (const animation of animations.values()) animation.cancel();
    animations.clear();
    if (engine) {
      // All effects initiated here have a lifetime below one second. Advancing
      // the shared engine expires them, also ending its idle animation loop.
      engine.advance(2);
      const canvas = document.querySelector('canvas.sakuga-fx');
      if (canvas) canvas.style.visibility = 'hidden';
    }
  }

  function prepare() {
    if (!active() || engine || loading) return;
    loading = (async () => {
      await Promise.resolve();
      try {
        if (!document.createElement('canvas').getContext('2d') || !window.Path2D)
          throw new Error('Canvas unavailable');
        await import('../vendor/sakuga-vfx/core.js');
        engine = window.SakugaFX;
        if (!engine || engine.version !== 2) throw new Error('Sakuga VFX unavailable');
        engine.tune.fxScale = 0.72;
        engine.tune.sfxSize = 0.8;
        if (!active()) clearEffects();
      } catch {
        engine = null;
        unavailable = true;
      } finally {
        loading = null;
        render();
      }
    })();
  }

  function setEnabled(next) {
    enabled = next;
    unavailable = false;
    if (!enabled || motion.matches) clearEffects();
    render();
    prepare();
  }

  toggle.addEventListener('click', () => {
    setEnabled(!enabled);
    try {
      localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
    } catch {
      status.textContent += '（端末への保存不可）';
    }
  });
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY || event.key === null) setEnabled(readPreference());
  });
  motion.addEventListener('change', () => {
    if (motion.matches) clearEffects();
    render();
    prepare();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearEffects();
    else prepare();
  });

  function animateControl(target) {
    if (typeof target.animate !== 'function') return;
    animations.get(target)?.cancel();
    const animation = target.animate(
      [
        { scale: '1', offset: 0 },
        { scale: '1.04 0.88', offset: 0.2 },
        { scale: '0.98 1.035', offset: 0.52 },
        { scale: '1', offset: 1 },
      ],
      { duration: 290, easing: 'ease-out' },
    );
    animations.set(target, animation);
    animation.finished
      .catch(() => {})
      .finally(() => {
        if (animations.get(target) === animation) animations.delete(target);
      });
  }

  function react(event) {
    if (!active() || !engine || !event.isTrusted || !(event.target instanceof Element)) return;
    const isChange = event.type === 'change';
    const target = event.target.closest(isChange ? CHANGE_SELECTOR : BUTTON_SELECTOR);
    if (
      !target ||
      target.closest('#themePicker, [inert], [aria-disabled="true"]') ||
      target.matches(':disabled') ||
      !target.getClientRects().length
    )
      return;

    // Rate-limit decorative work only. Never delay, stop or replay the real action.
    const now = performance.now();
    if (now - lastEffect < QUIET_MS) return;
    lastEffect = now;
    const { x, y, w, h } = engine.at(target);
    if (!w || !h) return;
    animateControl(target);

    // Native modal dialogs are above page-level canvases. Keep their local
    // squash feedback without drawing behind the dialog or moving its controls.
    if (target.closest('dialog[open]')) return;
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    if (accent) engine.P.accent = accent;

    // These are input reactions, never a claim that saving or submission succeeded.
    if (isChange) {
      engine.ring(x, y, { rx: Math.min(w / 2 + 8, 42), ry: 17, life: 0.38 });
      engine.kira(x + Math.min(w / 2 + 7, 38), y - 9, { life: 0.5 });
    } else if (target.matches('.primary:not(.nexus-module)')) {
      engine.burst(x, y, { r: 31, spikes: 10, life: 0.32 });
      engine.puff(x - Math.min(w / 2, 35), y + 8, { n: 3, size: 9, life: 0.5 });
      engine.shards(x, y, { n: 4, speed: 120, size: 5, life: 0.55 });
      engine.sfx('don', x + Math.min(w / 2 + 12, 45), y - Math.min(h / 2 + 12, 35), {
        size: 45,
        life: 0.65,
      });
    } else {
      engine.ticks(x + Math.min(w / 2, 28), y - Math.min(h / 2, 15), { n: 3, life: 0.38 });
      engine.kira(x - Math.min(w / 2, 25), y + 4, { r: 8, life: 0.45 });
    }
    const canvas = document.querySelector('canvas.sakuga-fx');
    if (canvas) canvas.style.visibility = 'visible';
  }

  document.addEventListener('click', react, { capture: true, passive: true });
  document.addEventListener('change', react, { capture: true, passive: true });
  render();
  prepare();
}
