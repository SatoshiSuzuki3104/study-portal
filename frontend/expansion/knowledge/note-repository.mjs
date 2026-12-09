import { applyNoteSave, prepareNote } from './research-note.mjs';

const FORMAT = 'nexus-research-note-v1';

export function validateSnapshot(snapshot, scope) {
  if (
    snapshot?.format !== FORMAT ||
    snapshot.scope !== scope ||
    !Number.isSafeInteger(snapshot.version) ||
    snapshot.version < 0 ||
    !Array.isArray(snapshot.notes)
  )
    throw new Error('invalid snapshot');
  const ids = new Set();
  const notes = snapshot.notes.map((row) => {
    const note = prepareNote(row, scope);
    if (
      row.schemaVersion !== 1 ||
      !Number.isSafeInteger(row.revision) ||
      row.revision < 1 ||
      typeof row.operationId !== 'string' ||
      !row.operationId ||
      typeof row.updatedAt !== 'string' ||
      !Number.isFinite(Date.parse(row.updatedAt)) ||
      ids.has(note.id)
    )
      throw new Error('invalid saved note');
    ids.add(note.id);
    return {
      ...note,
      revision: row.revision,
      operationId: row.operationId,
      updatedAt: row.updatedAt,
    };
  });
  return { format: FORMAT, scope, version: snapshot.version, notes };
}

// The host supplies durable, atomic, account-scoped compare-and-swap storage.
export function createNoteRepository({ scope, read, compareAndSwap, activeScope }) {
  if (typeof scope !== 'string' || !scope || scope === 'public')
    throw new Error('private scope required');
  if (![read, compareAndSwap, activeScope].every((fn) => typeof fn === 'function'))
    throw new Error('storage adapter required');
  function checkScope() {
    if (activeScope() !== scope) throw new Error('account changed');
  }
  async function snapshot() {
    checkScope();
    const saved = await read(scope);
    checkScope();
    if (saved === null) return { format: FORMAT, scope, version: 0, notes: [] };
    return validateSnapshot(saved, scope);
  }
  async function commit(previous, notes) {
    checkScope();
    const next = validateSnapshot({ ...previous, version: previous.version + 1, notes }, scope);
    const accepted = await compareAndSwap(scope, previous.version, next);
    if (accepted !== true) throw new Error('storage conflict or failure');
    checkScope();
    return next;
  }
  async function save(input, metadata) {
    const previous = await snapshot();
    const current = previous.notes.find((row) => row.id === input?.id);
    const updated = applyNoteSave(current, input, { ...metadata, scope });
    if (updated === current) return current;
    const notes = previous.notes.filter((row) => row.id !== updated.id);
    notes.push(updated);
    const result = await commit(previous, notes);
    return result.notes.find((row) => row.id === updated.id);
  }
  async function list(query = '') {
    const { notes } = await snapshot();
    const term = String(query).normalize('NFKC').toLowerCase().trim();
    return notes
      .filter((row) => {
        const searchable = [row.theme, row.question, row.hypothesis].join(' ');
        return searchable.normalize('NFKC').toLowerCase().includes(term);
      })
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  }
  async function restore(backup) {
    const incoming = validateSnapshot(backup, scope);
    const previous = await snapshot();
    const notes = new Map(previous.notes.map((row) => [row.id, row]));
    let added = 0;
    for (const row of incoming.notes) {
      const existing = notes.get(row.id);
      if (existing && JSON.stringify(existing) !== JSON.stringify(row))
        throw new Error('restore conflict');
      if (!existing) {
        notes.set(row.id, row);
        added++;
      }
    }
    if (added) await commit(previous, [...notes.values()]);
    return { added };
  }
  return { save, list, exportBackup: snapshot, restore };
}
