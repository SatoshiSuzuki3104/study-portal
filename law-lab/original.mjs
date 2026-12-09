const FILE_NAME = /^[a-f0-9]{64}\.json$/;
const LAW_ID = /^[0-9A-Z]{15}$/;
const BLOCKS = new Set(['ArticleCaption', 'ArticleTitle', 'Paragraph', 'Item', 'TableRow']);

export function originalLines(tree) {
  if (!tree || tree.tag !== 'Article') throw new Error('article tree required');
  const parts = [];
  function visit(value) {
    if (typeof value === 'string') {
      parts.push(value);
      return;
    }
    if (!value || typeof value.tag !== 'string' || !Array.isArray(value.children ?? []))
      throw new Error('invalid tree');
    if (BLOCKS.has(value.tag)) parts.push('\n');
    if (value.tag === 'TableColumn') parts.push('　');
    if (value.tag === 'Fig') parts.push('[図：公式原文参照]');
    for (const child of value.children ?? []) visit(child);
    if (BLOCKS.has(value.tag)) parts.push('\n');
  }
  visit(tree);
  return parts
    .join('')
    .split('\n')
    .filter((line) => line.trim());
}

export async function loadManifest(lawId, request = fetch) {
  if (!LAW_ID.test(lawId)) throw new Error('invalid law ID');
  const directory = './original/' + lawId + '/';
  const manifestResponse = await request(directory + 'manifest.json');
  if (!manifestResponse.ok) throw new Error('manifest unavailable');
  const manifest = await manifestResponse.json();
  if (
    manifest.schemaVersion !== 1 ||
    manifest.lawId !== lawId ||
    typeof manifest.revisionId !== 'string' ||
    !manifest.revisionId.startsWith(lawId + '_') ||
    manifest.status !== 'provider-response-not-editor-reviewed'
  )
    throw new Error('invalid manifest');
  return manifest;
}

export async function loadOriginal(lawId, number, request = fetch, existingManifest = null) {
  if (!LAW_ID.test(lawId)) throw new Error('invalid law ID');
  const directory = './original/' + lawId + '/';
  const manifest = existingManifest ?? (await loadManifest(lawId, request));
  if (manifest.lawId !== lawId) throw new Error('manifest identity mismatch');
  const filename = manifest.mainArticles?.[number];
  if (!FILE_NAME.test(filename ?? '')) throw new Error('article not available');
  const response = await request(directory + filename);
  if (!response.ok) throw new Error('article unavailable');
  const article = await response.json();
  if (
    article.lawId !== lawId ||
    article.revisionId !== manifest.revisionId ||
    article.entry?.number !== number ||
    article.entry?.tag !== 'Article' ||
    article.entry?.scope !== 'main-or-appendix' ||
    article.tree?.attr?.Num !== number
  )
    throw new Error('article identity mismatch');
  return {
    revisionId: manifest.revisionId,
    enforcementDate: manifest.enforcementDate,
    fetchedAt: manifest.fetchedAt,
    lines: originalLines(article.tree),
    deleted: article.entry.deleted === true,
  };
}
