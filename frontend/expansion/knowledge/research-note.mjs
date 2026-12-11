// EXP-α EX03: pure validation and optimistic save transition; no IO.
export function prepareNote(input, scope) {
  if (
    !input ||
    typeof scope !== 'string' ||
    !scope ||
    input.scope !== scope ||
    typeof input.id !== 'string' ||
    !input.id.trim() ||
    typeof input.theme !== 'string' ||
    !input.theme.trim()
  )
    throw new Error('invalid note or scope');
  const fields = [
    'theme',
    'question',
    'hypothesis',
    'conditions',
    'result',
    'uncertainty',
    'personalThought',
    'aiThought',
    'evidence',
    'analysisVersion',
  ];
  const result = { schemaVersion: 1, id: input.id, scope, status: input.status ?? 'investigating' };
  if (!['investigating', 'ongoing', 'closed'].includes(result.status))
    throw new Error('invalid status');
  for (const field of fields) {
    const value = input[field] ?? '';
    if (typeof value !== 'string' || value.length > 50000) throw new Error('invalid note field');
    result[field] = value;
  }
  const refs = input.references ?? [];
  if (!Array.isArray(refs) || refs.length > 100) throw new Error('invalid references');
  const kinds = new Set([
    'qualification',
    'engineering',
    'paper',
    'book',
    'encyclopedia',
    'observation',
    'graph',
    'ai-analysis',
  ]);
  result.references = refs.map((ref) => {
    if (
      !ref ||
      !kinds.has(ref.kind) ||
      typeof ref.id !== 'string' ||
      !ref.id.trim() ||
      !['public', scope].includes(ref.scope)
    )
      throw new Error('invalid reference');
    const copy = { kind: ref.kind, id: ref.id, scope: ref.scope };
    for (const field of [
      'title',
      'origin',
      'revision',
      'metricId',
      'sourceId',
      'location',
      'dataType',
      'unit',
      'start',
      'end',
      'timeBasis',
      'aggregation',
      'quality',
      'updatedAt',
      'source',
      'analysisVersion',
      'inputVersion',
    ]) {
      const value = ref[field];
      if (value != null) {
        if (typeof value !== 'string' || value.length > 10000)
          throw new Error('invalid reference field');
        copy[field] = value;
      }
    }
    if (ref.missingRate != null) {
      if (!Number.isFinite(ref.missingRate) || ref.missingRate < 0 || ref.missingRate > 1)
        throw new Error('invalid missing rate');
      copy.missingRate = ref.missingRate;
    }
    return copy;
  });
  return result;
}

export function applyNoteSave(current, input, { scope, expectedRevision, operationId, now }) {
  const note = prepareNote(input, scope);
  if (
    typeof operationId !== 'string' ||
    !operationId.trim() ||
    typeof now !== 'string' ||
    !Number.isFinite(Date.parse(now))
  )
    throw new Error('invalid save metadata');
  if (current && (current.scope !== scope || current.id !== note.id))
    throw new Error('scope or id mismatch');
  if (current?.operationId === operationId) {
    const old = prepareNote(current, scope);
    if (JSON.stringify(old) !== JSON.stringify(note)) throw new Error('operation id reused');
    return current;
  }
  const revision = current?.revision ?? 0;
  if (!Number.isSafeInteger(revision) || revision < 0 || expectedRevision !== revision)
    throw new Error('revision conflict');
  return { ...note, revision: revision + 1, operationId, updatedAt: now };
}
