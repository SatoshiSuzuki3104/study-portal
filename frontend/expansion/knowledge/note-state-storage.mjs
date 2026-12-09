// Field name and full-state atomic writer are supplied by the state owner.
export function createNoteStateStorage({ field, activeScope, readState, compareAndSwapState }) {
  if (typeof field !== 'string' || !/^[a-zA-Z][a-zA-Z0-9]*$/u.test(field)) {
    throw new Error('approved state field required');
  }
  if (['constructor', 'prototype'].includes(field)) throw new Error('invalid field');
  if (![activeScope, readState, compareAndSwapState].every((fn) => typeof fn === 'function')) {
    throw new Error('state owner callbacks required');
  }

  function checkScope(scope) {
    if (!scope || scope === 'public' || activeScope() !== scope) throw new Error('account changed');
  }

  async function stateFor(scope) {
    checkScope(scope);
    const state = await readState(scope);
    checkScope(scope);
    if (!state || typeof state !== 'object' || Array.isArray(state)) {
      throw new Error('account state unavailable');
    }
    return structuredClone(state);
  }

  async function read(scope) {
    const state = await stateFor(scope);
    return Object.hasOwn(state, field) ? state[field] : null;
  }

  async function compareAndSwap(scope, expectedVersion, next) {
    const state = await stateFor(scope);
    const previous = Object.hasOwn(state, field) ? state[field] : null;
    if (previous !== null && previous?.scope !== scope) return false;
    if ((previous?.version ?? 0) !== expectedVersion) return false;
    if (next?.scope !== scope || next.version !== expectedVersion + 1) return false;
    const replacement = { ...state, [field]: structuredClone(next) };
    checkScope(scope);
    const accepted = await compareAndSwapState(scope, state, replacement);
    checkScope(scope);
    return accepted === true;
  }

  return { read, compareAndSwap };
}
