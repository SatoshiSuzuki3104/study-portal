const FILE_NAME = /^[a-f0-9]{64}\.json$/;

export function availableArticles(manifest) {
  const main = manifest.mainArticles ?? {};
  const result = [];
  const seen = new Set();
  for (const entry of manifest.entries ?? []) {
    if (entry.tag !== 'Article' || !entry.path.includes('/MainProvision[')) continue;
    if (entry.scope !== 'main-or-appendix' || !FILE_NAME.test(main[entry.number] ?? '')) continue;
    if (seen.has(entry.number)) throw new Error('duplicate main article');
    seen.add(entry.number);
    result.push({
      number: entry.number,
      label: entry.title || '第' + entry.number + '条',
      deleted: entry.deleted === true,
    });
  }
  if (result.length !== Object.keys(main).length) throw new Error('incomplete main article index');
  return result;
}

export function sourceCoverage(manifest, available) {
  const expected = manifest.mainArticleCount;
  const known = Number.isSafeInteger(expected) && expected >= available;
  return {
    available,
    expected: known ? expected : null,
    complete:
      known && expected === available && manifest.publicationStatus === 'complete-projection',
  };
}
