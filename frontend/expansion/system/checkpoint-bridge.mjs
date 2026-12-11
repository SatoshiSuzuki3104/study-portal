// EX04: opt-in bridge to a host-owned, durable checkpoint repository.
import { prepareCheckpointSave } from './checkpoint-save.mjs';
import { restoreAttempt, startAttempt } from './engineering-lab.mjs';

function createCheckpointBridge(getContext, repository) {
  let busy = false;
  let generation = 0;

  function context() {
    try {
      const value = getContext();
      return value?.authorized === true && typeof value.scope === 'string' && value.scope
        ? value
        : null;
    } catch {
      return null;
    }
  }

  function validRecord(value, live, id) {
    if (value?.status !== 'stored' || !Number.isSafeInteger(value.revision)) return null;
    if (value.revision < 1) return null;
    try {
      const record = restoreAttempt(value.record, live.scope);
      if (record.id !== id) return null;
      startAttempt(id, live.scope, live.rows);
      return { revision: value.revision, record };
    } catch {
      return null;
    }
  }

  async function run(id, confirmed, operation) {
    if (confirmed !== true) return { status: 'denied' };
    if (busy) return { status: 'busy' };
    const initial = context();
    if (!initial || !repository) return { status: 'unavailable' };
    const scope = initial.scope;
    const token = generation;
    const current = () => {
      const live = context();
      if (token !== generation || live?.scope !== scope) return null;
      try {
        startAttempt(id, scope, live.rows);
        return live;
      } catch {
        return null;
      }
    };
    if (!current()) return { status: 'unavailable' };
    busy = true;
    try {
      const read = await repository.read({ scope, id });
      const live = current();
      if (!live) return { status: 'unavailable' };
      const stored = read?.status === 'empty' ? null : validRecord(read, live, id);
      if (!stored && read?.status !== 'empty') return { status: 'unavailable' };
      return await operation(stored, live, current);
    } catch {
      return { status: 'error' };
    } finally {
      busy = false;
    }
  }

  function load(id, confirmed) {
    return run(id, confirmed, (stored) =>
      stored ? { status: 'stored', ...stored } : { status: 'empty', revision: 0 },
    );
  }

  function save(input, expectedRevision, confirmed) {
    const initial = context();
    if (confirmed !== true) return Promise.resolve({ status: 'denied' });
    let record;
    try {
      record = restoreAttempt(input, initial?.scope);
    } catch {
      return Promise.resolve({ status: 'invalid' });
    }
    return run(record.id, confirmed, async (stored, live, current) => {
      const proposal = prepareCheckpointSave(record, live, stored, expectedRevision, true);
      if (proposal.status !== 'proposed') return proposal;
      // The repository must recheck authorization and revision atomically.
      const response = await repository.commit(proposal);
      const fresh = current();
      if (!fresh) return { status: 'unavailable' };
      if (response?.status === 'conflict') return { status: 'conflict' };
      const ack = validRecord(response, fresh, record.id);
      if (
        !ack ||
        ack.revision !== proposal.revision ||
        JSON.stringify(ack.record) !== JSON.stringify(proposal.record)
      ) {
        return { status: 'unverified' };
      }
      return { status: 'stored', ...ack };
    });
  }

  return {
    load,
    save,
    invalidate() {
      generation++;
    },
  };
}

export { createCheckpointBridge };
