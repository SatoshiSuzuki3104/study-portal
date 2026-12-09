// Host-owned lifecycle: no document lookup, storage, provider invocation or global state.
import { mountEngineeringLab, mountSystemMonitor } from './exp-gamma-ui.mjs';
import { mountNexusToday } from './nexus-today.mjs';

const MOUNTS = {
  EX04: mountEngineeringLab,
  EX09: mountSystemMonitor,
  EX10: mountNexusToday,
};

function createExpansionHost(getContext, navigate) {
  let active = null;
  let disposed = false;

  function close() {
    const previous = active;
    active = null;
    if (previous) previous.mount.dispose();
  }

  function contextFor(featureId) {
    try {
      const context = getContext(featureId);
      if (
        context?.authorized !== true ||
        typeof context.scope !== 'string' ||
        !context.scope
      ) {
        return null;
      }
      return context;
    } catch {
      return null;
    }
  }

  function open(featureId, root) {
    if (disposed || !Object.hasOwn(MOUNTS, featureId) || !root) return false;
    const context = contextFor(featureId);
    close();
    if (!context) return false;
    const scope = context.scope;
    const read = () => {
      const live = contextFor(featureId);
      return live?.scope === scope ? live : null;
    };
    const mount = MOUNTS[featureId](root, read, (target) => {
      if (!disposed && active?.root === root && read() && typeof navigate === 'function') {
        navigate(target);
      }
    });
    active = { featureId, root, scope, mount };
    return true;
  }

  function refresh() {
    if (!active || disposed) return;
    const context = contextFor(active.featureId);
    if (!context || context.scope !== active.scope) {
      close();
      return;
    }
    active.mount.refresh();
  }

  return {
    open,
    refresh,
    close,
    dispose() {
      close();
      disposed = true;
    },
  };
}

export { createExpansionHost };
