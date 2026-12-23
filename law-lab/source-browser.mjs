import { loadManifest, loadOriginal } from './original.mjs';
import { availableArticles, revisionNotice, sourceCoverage } from './source-browser-model.mjs';

const byId = (id) => document.getElementById(id);
const node = (tag, value) => {
  const element = document.createElement(tag);
  element.textContent = value;
  return element;
};
const panel = byId('source-browser');
const lawSelect = byId('source-law');
const articleSelect = byId('source-article');
const openButton = byId('source-open');
const status = byId('source-state');
const content = byId('source-content');
const source = byId('source-official');
let laws = [];
let activeManifest = null;
let generation = 0;
let initialized = false;

function resetArticles() {
  activeManifest = null;
  articleSelect.replaceChildren();
  articleSelect.disabled = true;
  openButton.disabled = true;
  content.replaceChildren();
}

async function selectLaw() {
  const ticket = ++generation;
  resetArticles();
  const law = laws.find((entry) => entry.id === lawSelect.value);
  if (!law) return;
  source.href = law.source;
  if (law.kind !== 'egov') {
    status.textContent = '別形式の公式資料です。原文の収録は未完了です。';
    return;
  }
  status.textContent = '収録済み索引を確認中…';
  try {
    const manifest = await loadManifest(law.id);
    if (ticket !== generation) return;
    const articles = availableArticles(manifest);
    const coverage = sourceCoverage(manifest, articles.length);
    activeManifest = manifest;
    status.textContent =
      '本則原典：' +
      coverage.available +
      ' / ' +
      (coverage.expected ?? '総数未確定') +
      '件。解説完成数とは異なります。' +
      revisionNotice(manifest.revisionId);
    for (const article of articles) {
      const option = node('option', article.label + (article.deleted ? '（削除）' : ''));
      option.value = article.number;
      articleSelect.append(option);
    }
    articleSelect.disabled = !articles.length;
    openButton.disabled = !articles.length;
  } catch {
    if (ticket !== generation) return;
    status.textContent = '収録済み索引を確認できません。公式法令を参照してください。';
  }
}

async function showArticle() {
  const manifest = activeManifest;
  if (!manifest || !articleSelect.value) return;
  const ticket = ++generation;
  content.textContent = '原典を読み込み中…';
  try {
    const article = await loadOriginal(manifest.lawId, articleSelect.value, fetch, manifest);
    if (ticket !== generation) return;
    content.replaceChildren(
      node('p', '版：' + article.revisionId),
      node('p', '施行日：' + (article.enforcementDate ?? '提供値なし')),
      node('p', '取得日時：' + article.fetchedAt),
      node('p', '簡易表示。図表・数式の完全な表現は公式原文を参照してください。'),
    );
    if (article.deleted) content.append(node('p', '削除条文'));
    for (const line of article.lines) content.append(node('p', line));
  } catch {
    if (ticket !== generation) return;
    content.textContent = '原典の読み込みに失敗しました。公式法令を参照してください。';
  }
}

async function initialize() {
  if (!panel.open || initialized) return;
  initialized = true;
  status.textContent = '法令一覧を読み込み中…';
  try {
    const response = await fetch('./laws.json');
    if (!response.ok) throw new Error('catalog unavailable');
    const catalog = await response.json();
    if (catalog.schemaVersion !== 1 || !Array.isArray(catalog.laws))
      throw new Error('invalid catalog');
    laws = catalog.laws;
    lawSelect.replaceChildren();
    for (const law of laws) {
      const option = node('option', law.title);
      option.value = law.id;
      lawSelect.append(option);
    }
    await selectLaw();
  } catch {
    initialized = false;
    status.textContent = '法令一覧を読み込めませんでした。再度開いてください。';
  }
}

lawSelect.addEventListener('change', selectLaw);
articleSelect.addEventListener('change', () => {
  generation++;
  content.replaceChildren();
});
openButton.addEventListener('click', showArticle);
panel.addEventListener('toggle', initialize);
