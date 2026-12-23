// Only these viewing dialogs opt in. The browser sends backdrop events to
// the topmost native modal, so the same gesture cannot dismiss a lower dialog.
(() => {
  const viewingDialogs =
    'dialog:modal:is(#nx-discovery, #nx-launch-gallery, #themePicker, .world523-dialog)';
  let press = null;

  function isBackdrop(event) {
    if (!event.target.matches?.(viewingDialogs)) return false;
    const rect = event.target.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX >= rect.right ||
      event.clientY < rect.top ||
      event.clientY >= rect.bottom
    );
  }

  document.addEventListener(
    'pointerdown',
    (event) => {
      if (!event.isPrimary) return;
      press =
        event.button === 0 && isBackdrop(event)
          ? {
              dialog: event.target,
              pointerId: event.pointerId,
              pointerType: event.pointerType,
              released: false,
            }
          : null;
    },
    true,
  );

  document.addEventListener(
    'pointerup',
    (event) => {
      if (!event.isPrimary || press?.pointerId !== event.pointerId) return;
      if (event.button === 0 && event.target === press.dialog && isBackdrop(event)) {
        press.released = true;
      } else {
        press = null;
      }
    },
    true,
  );

  document.addEventListener(
    'pointercancel',
    (event) => {
      if (press?.pointerId === event.pointerId) press = null;
    },
    true,
  );

  document.addEventListener(
    'close',
    (event) => {
      if (press?.dialog === event.target) press = null;
    },
    true,
  );

  // Close on the click so releasing the pointer cannot activate a lower layer.
  document.addEventListener(
    'click',
    (event) => {
      const gesture = press;
      press = null;
      // WebKit can report the click after a tap as a compatibility mouse event.
      const compatibilityClick = event.pointerType === 'mouse' && gesture?.pointerType === 'touch';
      if (
        !gesture?.released ||
        event.target !== gesture.dialog ||
        event.detail === 0 ||
        (!compatibilityClick &&
          typeof event.pointerId === 'number' &&
          event.pointerId !== gesture.pointerId) ||
        !isBackdrop(event)
      )
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
      gesture.dialog.close();
    },
    true,
  );
})();
