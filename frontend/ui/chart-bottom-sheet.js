/* N10-UI01: reusable chart detail bottom sheet. Opt-in; no data or storage changes. */
(function (global) {
  'use strict';
  const STYLE_ID = 'nexus-chart-sheet-style';
  function installStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
.nexus-chart-sheet-backdrop{position:fixed;inset:0;z-index:10900;background:rgba(12,24,35,.45)}
.nexus-chart-sheet{position:fixed;bottom:0;left:0;right:0;z-index:10901;max-height:88dvh;overflow:auto;overscroll-behavior:contain;background:Canvas;color:CanvasText;border-radius:20px 20px 0 0;box-shadow:0 -12px 40px rgba(0,0,0,.2);padding:16px max(16px,env(safe-area-inset-right)) max(20px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))}
.nexus-chart-sheet-header{display:flex;align-items:center;justify-content:space-between;gap:12px;position:sticky;top:-16px;background:Canvas;padding:8px 0 12px;z-index:1;border-bottom:1px solid #ddd}
.nexus-chart-sheet-close{min-width:44px;min-height:44px;border:1px solid #bbc7d2;border-radius:10px;background:Canvas;color:CanvasText;font-size:22px;cursor:pointer}
.nexus-chart-sheet-body{padding-top:16px;min-width:0}
.nexus-chart-sheet-body .world500-chart-actions{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
.nexus-chart-sheet-body .world500-chart-actions button{min-height:40px}
.nexus-chart-sheet-body details{margin:10px 0}
.nexus-chart-sheet-body summary{cursor:pointer}
.nexus-chart-sheet-body .world500-card-controls{display:grid;gap:8px;min-width:0}
.nexus-chart-sheet-body .world500-select-field{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;min-width:0;margin:8px 0}
.nexus-chart-sheet-body .world500-select-field select{width:100%;min-width:0}
.nexus-chart-sheet-body .world500-advanced-controls{display:flex;flex-wrap:wrap;gap:8px}
@media(min-width:800px){.nexus-chart-sheet{left:50%;right:auto;transform:translateX(-50%);width:min(720px,92vw)}}
@media(prefers-reduced-motion:no-preference){.nexus-chart-sheet{animation:nexus-sheet-in .2s ease-out}@keyframes nexus-sheet-in{from{translate:0 30px;opacity:.7}to{translate:0 0;opacity:1}}}
`;
    document.head.append(style);
  }
  function createChartBottomSheet() {
    let overlay = null;
    let sheet = null;
    let previousFocus = null;
    let onKeydown = null;
    let restoreContent = null;
    function close() {
      if (!sheet) return;
      document.removeEventListener('keydown', onKeydown);
      overlay.remove();
      sheet.remove();
      overlay = sheet = null;
      restoreContent?.();
      restoreContent = null;
      if (previousFocus?.isConnected) previousFocus.focus();
      previousFocus = null;
    }
    function open({ title = 'グラフの詳細', content, trigger, onClose, host } = {}) {
      close();
      installStyles();
      previousFocus = trigger || document.activeElement;
      restoreContent = onClose;
      overlay = document.createElement('div');
      overlay.className = 'nexus-chart-sheet-backdrop';
      overlay.addEventListener('click', close);
      sheet = document.createElement('section');
      sheet.className = 'nexus-chart-sheet';
      sheet.setAttribute('role', 'dialog');
      sheet.setAttribute('aria-modal', 'true');
      const headingId = 'nexus-chart-sheet-heading';
      sheet.setAttribute('aria-labelledby', headingId);
      const header = document.createElement('div');
      header.className = 'nexus-chart-sheet-header';
      const heading = document.createElement('strong');
      heading.id = headingId;
      heading.textContent = title;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'nexus-chart-sheet-close';
      button.setAttribute('aria-label', '詳細を閉じる');
      button.textContent = '×';
      button.addEventListener('click', close);
      header.append(heading, button);
      const body = document.createElement('div');
      body.className = 'nexus-chart-sheet-body';
      if (content instanceof Node) body.append(content);
      else if (typeof content === 'string') body.textContent = content;
      sheet.append(header, body);
      (host || document.fullscreenElement || document.body).append(overlay, sheet);
      onKeydown = (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          close();
        }
        if (event.key !== 'Tab') return;
        const focusable = Array.from(
          sheet.querySelectorAll(
            'button,[href],input,select,textarea,summary,[tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => !el.disabled && el.getClientRects().length);
        if (!focusable.length) {
          event.preventDefault();
          button.focus();
          return;
        }
        const first = focusable[0],
          last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      };
      document.addEventListener('keydown', onKeydown);
      button.focus();
      return { body, close };
    }
    return { open, close, isOpen: () => Boolean(sheet) };
  }
  global.NexusChartBottomSheet = { create: createChartBottomSheet };
})(window);
