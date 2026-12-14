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
  function isForward(next) {
    if (!before) return true;
    if (equal(next, before)) return true;
    if (!next || next.version <= before.version) return false;
    const byId = new Map(next.notes.map((note) => [note.id, note]));
    for (const old of before.notes) {
      const note = byId.get(old.id);
      if (!note || note.revision < old.revision) return false;
      if (note.revision === old.revision && !equal(note, old)) return false;
      if (note.revision > old.revision && note.operationId === old.operationId) return false;
    }
    return true;
  }

  if (!isForward(device) || !isForward(cloud)) {
    return { status: 'conflict', reason: 'invalid-progression' };
  }
  if (equal(device, cloud)) return { status: 'unchanged', snapshot: device };
  if (equal(device, before)) return { status: 'remote', snapshot: cloud };
  if (equal(cloud, before)) return { status: 'local', snapshot: device };
  return { status: 'conflict', reason: 'concurrent-change' };
}
