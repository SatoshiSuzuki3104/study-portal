// Pure save proposal; the host must enforce atomic compare-and-set and durable acknowledgement.
import { restoreAttempt, startAttempt } from './engineering-lab.mjs';

function prepareCheckpointSave(input, context, current, expectedRevision, confirmed) {
  if (confirmed !== true || context?.authorized !== true) {
    return { status: 'denied' };
  }
  try {
    const record = restoreAttempt(input, context.scope);
    startAttempt(record.id, context.scope, context.rows);
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
      return { status: 'invalid' };
    }
    if (current == null) {
      if (expectedRevision !== 0) return { status: 'conflict' };
      return { status: 'proposed', expectedRevision, revision: 1, record };
    }
    const previous = restoreAttempt(current.record, context.scope);
    if (
      current.revision !== expectedRevision ||
      current.revision < 1 ||
      current.revision >= Number.MAX_SAFE_INTEGER ||
      previous.id !== record.id
    ) {
      return { status: 'conflict' };
    }
    if (JSON.stringify(previous) === JSON.stringify(record)) {
      return { status: 'unchanged', revision: current.revision, record };
    }
    if (
      previous.completed ||
      previous.answers.length > record.answers.length ||
      previous.answers.some((answer, index) => record.answers[index] !== answer)
    ) {
      return { status: 'conflict' };
    }
    return {
      status: 'proposed',
      expectedRevision,
      revision: expectedRevision + 1,
      record,
    };
  } catch {
    return { status: 'invalid' };
  }
}

export { prepareCheckpointSave };
