import { createRelationshipGraph } from './relationship-graph.mjs';

const KIND_LABELS = {
  qualification: '資格問題',
  engineering: '実務教材',
  paper: '論文',
  book: '文献',
  encyclopedia: '百科事典',
  observation: '観測指標',
};
const REASONS = {
  'last-incorrect': '直近の自力解答が不正解',
  weak: '苦手判定あり',
  due: '復習期限到来',
  scheduled: '復習予定あり',
  'no-record': '復習記録なし',
};

function createElement(root, tag, text = '') {
  const node = root.ownerDocument.createElement(tag);
  node.textContent = text;
  return node;
}

function createButton(root, label, action) {
  const button = createElement(root, 'button', label);
  button.type = 'button';
  button.addEventListener('click', action);
  return button;
}

function createFilter(root, label, kinds) {
  const wrapper = createElement(root, 'label', label);
  const select = createElement(root, 'select');
  const all = createElement(root, 'option', 'すべて');
  all.value = '';
  select.append(all);
  for (const kind of kinds) {
    const option = createElement(root, 'option', KIND_LABELS[kind]);
    option.value = kind;
    select.append(option);
  }
  wrapper.append(select);
  return { wrapper, select };
}

function createPanel(root, title) {
  const heading = createElement(root, 'h3', title);
  const status = createElement(root, 'p');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  const results = createElement(root, 'div');
  return { heading, status, results };
}

export function mountKnowledgeMap(root, bridge) {
  const { heading, status, results } = createPanel(root, '知識相関マップ');
  const queryLabel = createElement(root, 'label', '横断検索');
  const query = createElement(root, 'input');
  query.type = 'search';
  query.placeholder = 'テーマ・キーワード';
  queryLabel.append(query);
  const { wrapper, select } = createFilter(root, '知識の種類', Object.keys(KIND_LABELS));
  const relations = createElement(root, 'div');
  const pageSize = 20;
  let offset = 0;
  function clear() {
    results.replaceChildren();
    relations.replaceChildren();
    status.textContent = '';
  }
  function fail() {
    clear();
    status.textContent = 'データを取得できません。再度開いてください。';
  }
  function navigate(kind, id) {
    try {
      if (!bridge.navigate(kind, id)) fail();
    } catch {
      fail();
    }
  }
  function showRelated(item) {
    relations.replaceChildren();
    try {
      const edges = bridge.related(item.kind, item.id, 12);
      relations.append(createElement(root, 'h4', item.title + ' の関連知識'));
      if (edges.length && typeof root.ownerDocument.createElementNS === 'function') {
        relations.append(createRelationshipGraph(root.ownerDocument, item, edges));
      }
      for (const edge of edges) {
        const row = createElement(root, 'p');
        const label = KIND_LABELS[edge.target.kind] + '｜' + edge.target.title;
        const evidence = '推定関係：共通キーワード ' + edge.evidence.join('、');
        row.append(createElement(root, 'span', evidence + '｜'));
        const open = () => navigate(edge.target.kind, edge.target.id);
        row.append(createButton(root, label, open));
        relations.append(row);
      }
      if (!edges.length) relations.append(createElement(root, 'p', '関連知識なし'));
    } catch {
      fail();
    }
  }
  function render() {
    clear();
    try {
      bridge.refresh();
      const selection = bridge.search(query.value, {
        kind: select.value || null,
        offset,
        limit: pageSize,
      });
      const message = query.value.trim() ? selection.total + '件' : '検索語を入力してください。';
      status.textContent = message;
      for (const item of selection.items) {
        const row = createElement(root, 'p');
        const label = KIND_LABELS[item.kind] + '｜' + item.title;
        row.append(createButton(root, label, () => navigate(item.kind, item.id)));
        row.append(createButton(root, '関連知識', () => showRelated(item)));
        results.append(row);
      }
      if (offset > 0) {
        results.append(
          createButton(root, '前へ', () => {
            offset = Math.max(0, offset - pageSize);
            render();
          }),
        );
      }
      if (offset + pageSize < selection.total) {
        results.append(
          createButton(root, '次へ', () => {
            offset += pageSize;
            render();
          }),
        );
      }
    } catch {
      fail();
    }
  }
  function reset() {
    offset = 0;
    render();
  }
  const form = createElement(root, 'form');
  const submit = createElement(root, 'button', '検索');
  submit.type = 'submit';
  form.append(queryLabel, wrapper, submit);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    reset();
  });
  select.addEventListener('change', reset);
  root.replaceChildren(heading, form, status, results, relations);
  return { refresh: reset, clear, dispose: () => root.replaceChildren() };
}

export function mountRecall(root, bridge) {
  const { heading, status, results } = createPanel(root, '統合復習');
  const kinds = ['qualification', 'book', 'paper', 'encyclopedia'];
  const { wrapper, select } = createFilter(root, '復習対象', kinds);
  function fail() {
    results.replaceChildren();
    status.textContent = '復習候補を取得できません。';
  }
  function render() {
    results.replaceChildren();
    try {
      bridge.refresh();
      const selection = bridge.recall({ kind: select.value || null, limit: 30 });
      status.textContent = selection.total + '件（最大30件表示）';
      if (!selection.total) status.textContent = '復習候補なし';
      for (const item of selection.items) {
        const row = createElement(root, 'p');
        const reason = REASONS[item.reason] ?? '判定根拠不明';
        const label = KIND_LABELS[item.kind] + '｜' + item.title;
        row.append(
          createButton(root, label, () => {
            try {
              if (!bridge.navigate(item.kind, item.id)) fail();
            } catch {
              fail();
            }
          }),
        );
        row.append(createElement(root, 'span', '｜' + reason));
        results.append(row);
      }
    } catch {
      fail();
    }
  }
  const update = createButton(root, '復習候補を更新', render);
  select.addEventListener('change', render);
  root.replaceChildren(heading, wrapper, update, status, results);
  render();
  return {
    refresh: render,
    clear: () => {
      results.replaceChildren();
      status.textContent = '';
    },
    dispose: () => root.replaceChildren(),
  };
}
