const { test } = require('node:test');
const assert = require('node:assert/strict');

class FixtureNode {
  constructor(tag, document) {
    this.tag = tag;
    this.ownerDocument = document;
    this.children = [];
    this.events = {};
    this.value = '';
    this.textContent = '';
  }
  append(...nodes) {
    this.children.push(...nodes);
  }
  replaceChildren(...nodes) {
    this.children = nodes;
  }
  setAttribute() {}
  addEventListener(name, fn) {
    this.events[name] = fn;
  }
  find(predicate) {
    if (predicate(this)) return this;
    for (const child of this.children) {
      const found = child.find(predicate);
      if (found) return found;
    }
    return null;
  }
}

function fixture() {
  const document = {
    createElement: (tag) => new FixtureNode(tag, document),
    createElementNS: (ns, tag) => new FixtureNode(tag, document),
  };
  const root = document.createElement('div');
  const item = { kind: 'paper', id: 'p', title: '気温研究' };
  const visits = [];
  let scopeValid = true;
  const bridge = {
    refresh: () => {
      if (!scopeValid) throw new Error('account changed');
    },
    search: () => ({ total: 1, items: [item] }),
    related: () => [
      {
        target: { kind: 'observation', id: 'WX.01', title: '気温' },
        evidence: ['気温'],
      },
    ],
    recall: () => ({ total: 1, items: [{ ...item, reason: 'due' }] }),
    navigate: (kind, id) => {
      visits.push([kind, id]);
      return true;
    },
  };
  return { root, bridge, visits, invalidate: () => (scopeValid = false) };
}

test('EX01 UI renders search and evidence and delegates navigation', async () => {
  const path = '../../frontend/expansion/knowledge/knowledge-ui.mjs';
  const { mountKnowledgeMap } = await import(path);
  const { root, bridge, visits, invalidate } = fixture();
  const panel = mountKnowledgeMap(root, bridge);
  root.find((node) => node.tag === 'input').value = '気温';
  root.find((node) => node.tag === 'form').events.submit({ preventDefault() {} });
  const result = root.find((node) => node.textContent === '論文｜気温研究');
  result.events.click();
  root.find((node) => node.textContent === '関連知識').events.click();
  const evidence = '共通キーワード 気温';
  assert.ok(root.find((node) => node.textContent.includes(evidence)));
  assert.ok(root.find((node) => node.tag === 'svg'));
  assert.deepEqual(visits, [['paper', 'p']]);
  invalidate();
  panel.refresh();
  assert.equal(
    root.find((node) => node.textContent === '論文｜気温研究'),
    null,
  );
  panel.dispose();
  assert.equal(root.children.length, 0);
});

test('EX08 UI exposes reasons and does not write review history', async () => {
  const path = '../../frontend/expansion/knowledge/knowledge-ui.mjs';
  const { mountRecall } = await import(path);
  const { root, bridge, visits, invalidate } = fixture();
  const panel = mountRecall(root, bridge);
  assert.ok(root.find((node) => node.textContent === '｜復習期限到来'));
  root.find((node) => node.textContent === '論文｜気温研究').events.click();
  assert.deepEqual(visits, [['paper', 'p']]);
  invalidate();
  panel.refresh();
  assert.equal(
    root.find((node) => node.textContent === '論文｜気温研究'),
    null,
  );
  panel.dispose();
  assert.equal(root.children.length, 0);
});
