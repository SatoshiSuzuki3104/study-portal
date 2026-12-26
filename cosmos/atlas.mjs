import { topics } from './catalog.mjs?v=final04-1';

const categories = [
  '太陽系',
  '太陽系外惑星',
  '恒星',
  '高エネルギー天体',
  '星雲・星団',
  '銀河',
  '銀河群・銀河団',
  '超銀河団',
  '宇宙大規模構造',
  '宇宙論・宇宙物理',
];
const get = (id) => document.getElementById(id);
const filter = get('category');
const query = get('query');
const primary = get('primary');
const secondary = get('secondary');
const dialog = document.querySelector('dialog');
const detail = get('topic-detail');
const sizeById = new Map(
  topics
    .filter((topic) => Number.isFinite(topic.scale) && topic.scale > 0)
    .sort((a, b) => a.scale - b.scale)
    .map((topic) => [topic.id, topic]),
);

function element(tag, label) {
  const node = document.createElement(tag);
  node.textContent = label;
  return node;
}

function link(label, url) {
  const node = element('a', label);
  node.href = url;
  return node;
}

function renderScale() {
  const a = sizeById.get(primary.value);
  const b = sizeById.get(secondary.value);
  const position = (value) => `${((Math.log10(value) + 10) / 21) * 100}%`;
  get('marker').style.left = position(a.scale);
  get('comparison').style.left = position(b.scale);
  const ratio = (a.scale / b.scale).toLocaleString('ja-JP', { maximumSignificantDigits: 3 });
  get('scale-result').textContent =
    `${a.ja}（${a.measure}）÷ ${b.ja}（${b.measure}）＝ 約${ratio}倍。代表寸法の比（距離・面積・質量の比ではありません）。`;
}

function renderMedia(topic) {
  const media = topic.media;
  if (!media) return element('p', '画像未収録');
  const figure = element('figure', '');
  if (media.image) {
    const image = element('img', '');
    image.alt = media.label;
    image.decoding = 'async';
    image.addEventListener(
      'error',
      () => image.replaceWith(element('p', '画像を取得できませんでした。')),
      {
        once: true,
      },
    );
    image.src = media.image;
    figure.append(image);
  } else {
    figure.append(element('p', '画像未収録（原典へのリンクのみ）'));
  }
  const caption = element('figcaption', `${media.label}｜${media.credit}`);
  figure.append(caption, link('画像原典', media.source));
  if (media.terms) figure.append(' · ', link('利用条件', media.terms));
  return figure;
}

function renderQuestion([question, choices, answer, explanation]) {
  const section = element('fieldset', '');
  const feedback = element('p', '');
  feedback.setAttribute('aria-live', 'polite');
  section.append(element('legend', question));
  choices.forEach((choice, index) => {
    const button = element('button', choice);
    button.addEventListener('click', () => {
      feedback.textContent = `${index === answer ? '正解' : '不正解'}。 ${explanation}`;
    });
    section.append(button);
  });
  section.append(feedback);
  return section;
}

function openTopic(topic) {
  const heading = element('h2', topic.ja);
  heading.id = 'topic-title';
  detail.replaceChildren(
    heading,
    element('p', `${topic.en}｜${topic.kind}`),
    element('p', topic.body),
    element('p', '科学的根拠：' + topic.evidence),
  );
  if (topic.measure) detail.append(element('p', topic.measure));
  if (topic.extra) detail.append(element('p', topic.extra));
  detail.append(renderMedia(topic));
  if (topic.portal) {
    detail.append(
      link(
        'NEXUS に戻り「日々の発見」→「太陽系外惑星図鑑」を選択',
        '../技術資格 Study Portal Ver.2.6.html#nx-discovery-open',
      ),
    );
  }
  if (topic.lessons) {
    detail.append(element('h3', topic.ja + 'の学習'));
    for (const [level, body] of topic.lessons) {
      detail.append(element('h4', level), element('p', body));
    }
    detail.append(element('h3', '確認問題'), ...topic.questions.map(renderQuestion));
  }
  const references = element('ul', '');
  for (const [index, url] of topic.refs.entries()) {
    const item = element('li', '');
    item.append(link(`原典 ${index + 1}｜${new URL(url).hostname}`, url));
    references.append(item);
  }
  detail.append(element('h3', '出典'), references);
  dialog.showModal();
}

function renderTopics() {
  const terms = query.value.normalize('NFKC').trim().toLowerCase().split(/\s+/);
  const filtered = topics.filter((topic) => {
    const search = [topic.ja, topic.en, topic.kind, categories[topic.cat], topic.id]
      .join(' ')
      .normalize('NFKC')
      .toLowerCase();
    return (
      (filter.value === 'all' || Number(filter.value) === topic.cat) &&
      terms.every((term) => search.includes(term))
    );
  });
  get('count').textContent = filtered.length
    ? `${filtered.length}件`
    : '該当する項目はありません。';
  get('topics').replaceChildren(
    ...filtered.map((topic) => {
      const card = element('article', '');
      card.dataset.topicId = topic.id;
      const button = element('button', '詳細を見る');
      button.setAttribute('aria-label', `${topic.ja}の詳細を見る`);
      button.addEventListener('click', () => openTopic(topic));
      card.append(
        element('small', categories[topic.cat]),
        element('h3', topic.ja),
        element('p', topic.body),
        element('p', '科学的根拠：' + topic.evidence),
        button,
      );
      return card;
    }),
  );
}

filter.add(new Option('全分野', 'all'));
categories.forEach((name, index) => filter.add(new Option(name, index)));
for (const [id, topic] of sizeById) {
  primary.add(new Option(topic.ja, id));
  secondary.add(new Option(topic.ja, id));
}
primary.value = 'COS-08-001';
secondary.value = 'COS-06-001';
query.addEventListener('input', renderTopics);
filter.addEventListener('change', renderTopics);
primary.addEventListener('change', renderScale);
secondary.addEventListener('change', renderScale);
renderScale();
renderTopics();
