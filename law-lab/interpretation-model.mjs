export const STANDARD_LAW = '409M50000400052';

export function validateInterpretationIndex(data) {
  if (
    data.schemaVersion !== 1 ||
    data.standardLawId !== STANDARD_LAW ||
    data.status !== 'partial-source-referenced-draft' ||
    !Array.isArray(data.entries)
  )
    throw new Error('invalid interpretation index');
  const seen = new Set();
  for (const entry of data.entries) {
    if (!/^\d+(?:_\d+)*$/.test(entry.number) || seen.has(entry.number))
      throw new Error('duplicate or invalid interpretation number');
    seen.add(entry.number);
    if (entry.pdfPage !== undefined && (!Number.isSafeInteger(entry.pdfPage) || entry.pdfPage < 1))
      throw new Error('invalid PDF page');
    const targets = new Set();
    if (!Array.isArray(entry.relations) || !entry.relations.length)
      throw new Error('missing relations');
    for (const relation of entry.relations) {
      if (
        !/^\d+(?:_\d+)*$/.test(relation.standardNumber) ||
        targets.has(relation.standardNumber) ||
        !relation.scope
      )
        throw new Error('invalid relation');
      targets.add(relation.standardNumber);
    }
  }
  return data;
}

export function forStandard(data, lawId, number) {
  if (lawId !== STANDARD_LAW) return [];
  return data.entries.filter((entry) =>
    entry.relations.some((relation) => relation.standardNumber === number),
  );
}

export function forInterpretation(data, number) {
  return data.entries.find((entry) => entry.number === number) ?? null;
}

export function interpretationSourceUrl(data, entry) {
  return data.source + (entry.pdfPage ? '#page=' + entry.pdfPage : '');
}
