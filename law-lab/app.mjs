import {
  articleKey,
  articleLabel,
  validState,
  searchArticles,
  learningProgress,
} from './model.mjs';
import { loadOriginal } from './original.mjs';
import { loadLessonCatalog } from './lesson-catalogs.mjs';
import { createInterpretationBrowser } from './interpretation-browser.mjs';
import { STANDARD_LAW } from './interpretation-model.mjs';

const storageKey = 'nexus.law-lab.v1.progress';
const byId = (id) => document.getElementById(id);
const node = (tag, value) => {
  const element = document.createElement(tag);
  element.textContent = value;
  return element;
};
let states = {};
let storageAvailable = true;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) states = saved;
} catch {
  storageAvailable = false;
}
let catalog;
let selected = null;
let catalogGeneration = 0;
const interpretation = createInterpretationBrowser((number) => {
  byId('lesson-law').value = STANDARD_LAW;
  byId('query').value = '';
  byId('filter').value = 'all';
  switchLaw(number);
});
function renderList() {
  if (!catalog) return;
  const list = searchArticles(
    catalog.articles,
    byId('query').value,
    byId('filter').value,
    states,
    catalog.lawId,
  );
  const { done, total } = learningProgress(catalog.articles, states, catalog.lawId);
  byId('progress').textContent =
    '初稿教材の学習済み ' +
    done +
    ' / ' +
    total +
    '件（全法令の完成率ではありません）' +
    (storageAvailable ? '' : ' / 保存不可：この画面内のみ');
  const target = byId('results');
  target.replaceChildren();
  for (const article of list) {
    const button = node('button', articleLabel(article.number) + ' ' + article.title);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(selected === article.number));
    button.addEventListener('click', () => {
      selected = article.number;
      renderArticle();
      renderList();
    });
    target.append(button);
  }
  if (!list.length) target.append(node('p', '該当する初稿教材はありません。'));
}
function renderArticle() {
  if (!catalog) return;
  const activeLawId = catalog.lawId;
  const article = catalog.articles.find((entry) => entry.number === selected);
  const target = byId('article');
  target.replaceChildren();
  if (!article) {
    target.append(node('p', '条文を選択してください。'));
    return;
  }
  target.append(node('h2', articleLabel(article.number) + ' ' + article.title));
  const source = node('a', '公式原文を開く（法令全文）');
  source.href = catalog.source;
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  target.append(source);
  const originalPanel = node('details', '');
  const originalBody = node('div', '');
  originalPanel.append(node('summary', '取得済み原典を表示'), originalBody);
  let attempted = false;
  originalPanel.addEventListener('toggle', async () => {
    if (!originalPanel.open || attempted) return;
    attempted = true;
    originalBody.textContent = '原典を読み込み中…';
    try {
      const original = await loadOriginal(activeLawId, article.number);
      originalBody.replaceChildren(
        node('p', '版：' + original.revisionId),
        node('p', '施行日：' + (original.enforcementDate ?? '提供値なし')),
        node('p', '取得日時：' + original.fetchedAt),
        node('p', '簡易テキスト表示。図・表・数式の正確な表現は公式原文を参照してください。'),
      );
      if (original.deleted) originalBody.append(node('p', '削除条文'));
      for (const line of original.lines) originalBody.append(node('p', line));
    } catch {
      originalBody.textContent = '取得済み原典を確認できません。公式原文リンクを参照してください。';
      attempted = false;
    }
  });
  target.append(
    originalPanel,
    node(
      'p',
      article.reviewStatus === 'source-referenced-draft'
        ? '原典参照済みの初稿。独立校閲は未完了です。'
        : '以下は未照合の編集者初稿です。',
    ),
  );
  for (const [heading, value] of [
    ['概要', article.summary],
    ['制度の目的', article.purpose],
    ['工学的背景', article.engineering],
    ['自治体実務の例', article.example],
    ['ひっかけ', article.trap],
  ]) {
    target.append(node('h3', heading), node('p', value));
  }
  if (Array.isArray(article.paragraphNotes)) {
    target.append(node('h3', '項・規定別の解説（初稿）'));
    for (const note of article.paragraphNotes) target.append(node('p', note));
  }
  const interpretationSection = interpretation.section(activeLawId, article.number);
  if (interpretationSection) target.append(interpretationSection);
  target.append(node('h3', '確認問題'), node('p', article.question));
  const answer = node('details', '');
  answer.append(node('summary', '解答を表示'), node('p', article.answer));
  target.append(answer, node('h3', '関連条文'));
  for (const number of article.related) {
    const button = node('button', articleLabel(number));
    button.type = 'button';
    button.addEventListener('click', () => {
      selected = number;
      renderArticle();
      renderList();
    });
    target.append(button);
  }
  const label = node('label', '学習状態');
  label.htmlFor = 'article-status';
  const select = node('select', '');
  select.id = 'article-status';
  for (const [value, title] of [
    ['unseen', '未学習'],
    ['review', '復習'],
    ['done', '学習済み'],
  ]) {
    const option = node('option', title);
    option.value = value;
    select.append(option);
  }
  const key = articleKey(activeLawId, article.number);
  select.value = validState(states[key]);
  select.addEventListener('change', () => {
    states[key] = validState(select.value);
    try {
      localStorage.setItem(storageKey, JSON.stringify(states));
    } catch {
      storageAvailable = false;
    }
    renderList();
  });
  target.append(label, select);
}
async function switchLaw(requestedNumber = null) {
  const generation = ++catalogGeneration;
  catalog = null;
  selected = null;
  byId('results').replaceChildren();
  byId('article').replaceChildren();
  byId('progress').textContent = '教材を読み込み中…';
  try {
    const next = await loadLessonCatalog(byId('lesson-law').value);
    if (generation !== catalogGeneration) return;
    catalog = next;
    selected = requestedNumber ?? catalog.articles[0]?.number ?? null;
    renderList();
    renderArticle();
    if (requestedNumber) byId('article').scrollIntoView({ block: 'start' });
  } catch {
    if (generation !== catalogGeneration) return;
    byId('progress').textContent =
      '教材を読み込めませんでした。通信状態を確認して再読込してください。';
  }
}
byId('query').addEventListener('input', renderList);
byId('filter').addEventListener('change', renderList);
byId('lesson-law').addEventListener('change', () => switchLaw());
switchLaw();
