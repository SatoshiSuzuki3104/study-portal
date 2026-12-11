// EX04: explicit portable checkpoint, not cloud synchronization.
import { restoreAttempt, startAttempt } from './engineering-lab.mjs';

const MAX_CHECKPOINT_LENGTH = 4096;

function exportCheckpoint(input, scope, existingRows, confirmed) {
  if (confirmed !== true) throw new Error('Explicit export required');
  const record = restoreAttempt(input, scope);
  startAttempt(record.id, scope, existingRows);
  return JSON.stringify({ format: 'nexus-ex04-checkpoint', record });
}

function importCheckpoint(text, scope, existingRows, current, confirmed) {
  if (confirmed !== true) throw new Error('Explicit import required');
  if (typeof text !== 'string' || text.length > MAX_CHECKPOINT_LENGTH) {
    throw new Error('Invalid checkpoint size');
  }
  const data = JSON.parse(text);
  if (data?.format !== 'nexus-ex04-checkpoint') throw new Error('Unknown checkpoint format');
  const record = restoreAttempt(data.record, scope);
  startAttempt(record.id, scope, existingRows);
  if (current !== null && current !== undefined) {
    const existing = restoreAttempt(current, scope);
    if (JSON.stringify(existing) !== JSON.stringify(record)) {
      throw new Error('Existing checkpoint differs; import must not overwrite it');
    }
  }
  return record;
}

export { exportCheckpoint, importCheckpoint };
