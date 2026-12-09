import { validateSnapshot } from './note-repository.mjs';

// Whole-field three-way merge decision; never recursively mix note revisions.
// The state owner remains responsible for explicit conflict resolution and CAS.
export function decideNoteSnapshotMerge({ scope, base, local, remote }) {
  if (typeof scope !== 'string' || !scope || scope === 'public') {
    throw new Error('private scope required');
  }

  function canonical(value) {
    if (value === undefined || value === null) return null;
    return validateSnapshot(value, scope);
  }

  const before = canonical(base);
  const device = canonical(local);
  const cloud = canonical(remote);
  const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);

  // Deletion is not supported by the note repository. Do not infer deletion
  // from a missing field in a legacy client or incomplete remote snapshot.
  if (before && (!device || !cloud)) return { status: 'conflict', reason: 'missing-field' };
  if (equal(device, cloud)) return { status: 'unchanged', snapshot: device };
  if (equal(device, before)) return { status: 'remote', snapshot: cloud };
  if (equal(cloud, before)) return { status: 'local', snapshot: device };
  return { status: 'conflict', reason: 'concurrent-change' };
}
