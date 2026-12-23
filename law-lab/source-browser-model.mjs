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

// e-Gov law_data, 2026-12-23. Match only the two audited historical snapshots.
export function revisionNotice(revisionId) {
  if (
    revisionId === '340CO0000000206_20260401_507CO0000000384' ||
    revisionId === '407M50000400077_20260401_507M60000400068'
  ) {
    return ' 旧版を表示しています。収録版は2026年4月1日施行です。2026年12月23日にe-Govで同年12月2日施行版を確認しました。適用する条文は「公式法令を参照」で確認してください。';
  }
  return '';
}
