const CATALOGS = {
  '339AC0000000170': './articles.json',
  '409M50000400052': './articles-technical-standard.json',
};

export async function loadLessonCatalog(lawId, request = fetch) {
  if (!Object.hasOwn(CATALOGS, lawId)) throw new Error('unknown lesson catalog');
  const response = await request(CATALOGS[lawId]);
  if (!response.ok) throw new Error('catalog unavailable');
  const catalog = await response.json();
  if (
    catalog.schemaVersion !== 1 ||
    catalog.lawId !== lawId ||
    catalog.status !== 'draft-unverified' ||
    !Array.isArray(catalog.articles)
  )
    throw new Error('invalid lesson catalog');
  return catalog;
}
