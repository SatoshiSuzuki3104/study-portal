// Atomic three-way checkpoint decision, independent of the shared cloud merge.
import { restoreAttempt, startAttempt } from './engineering-lab.mjs';

function mergeCheckpoint(base, local, remote, context, id) {
  const conflict = (reason) => ({ status: 'conflict', reason });
  if (context?.authorized !== true) return { status: 'denied' };
  function normalize(value) {
    if (value === null) return null;
    if (!Number.isSafeInteger(value?.revision) || value.revision < 1) {
      throw new Error('Invalid revision');
    }
    const record = restoreAttempt(value.record, context.scope);
    if (record.id !== id) throw new Error('Different exercise');
    return { revision: value.revision, record };
  }
  const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);
  function validProgress(previous, next) {
    if (equal(previous, next)) return true;
    if (!next) return false; // Never interpret an absent snapshot as permission to delete.
    if (!previous) return true;
    if (next.revision <= previous.revision || previous.record.completed) return false;
    const before = previous.record.answers;
    const after = next.record.answers;
    return before.length <= after.length && before.every((answer, i) => answer === after[i]);
  }
  try {
    startAttempt(id, context.scope, context.rows);
    const b = normalize(base);
    const l = normalize(local);
    const r = normalize(remote);
    if (!validProgress(b, l) || !validProgress(b, r)) return conflict('invalid-progress');
    // Copy one whole validated record, never combine its individual fields.
    if (equal(l, r)) return { status: 'resolved', value: l };
    if (equal(l, b)) return { status: 'resolved', value: r };
    if (equal(r, b)) return { status: 'resolved', value: l };
    return conflict('concurrent-change');
  } catch {
    return conflict('invalid-snapshot');
  }
}

export { mergeCheckpoint };
