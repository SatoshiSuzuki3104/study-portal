const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = '../../frontend/expansion/knowledge/research-note-ui.mjs';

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

async function fixture() {
  const { mountResearchNote } = await import(path);
  const document = {
    createElement: (tag) => new FixtureNode(tag, document),
  };
  const root = document.createElement('div');
  let stored = [];
  let active = 'synthetic';
  let fail = false;
  let seq = 0;
  let restoreWait = null;
  const repository = {
    list: async () => stored,
    save: async (input, meta) => {
      if (fail) throw new Error('quota');
      const saved = { ...input, revision: meta.expectedRevision + 1 };
      stored = [saved];
      return saved;
    },
    exportBackup: async () => ({ notes: stored }),
    restore: async () => {
      if (restoreWait) await restoreWait;
      return { added: 0 };
    },
  };
  const panel = mountResearchNote(root, repository, {
    scope: 'synthetic',
    activeScope: () => active,
    newId: () => 'id-' + ++seq,
    now: () => '2026-12-09T00:00:00Z',
    confirm: () => true,
    findReferences: () => [
      { kind: 'paper', id: 'p', scope: 'synthetic', title: '電力研究', revision: 'v1' },
    ],
  });
  const click = (label) => root.find((n) => n.textContent === label).events.click();
  const field = (label) => root.find((n) => n.textContent === label).children[0];
  return {
    root,
    panel,
    click,
    field,
    stored: () => stored,
    fail: () => (fail = true),
    switchAccount: () => (active = 'other'),
    deferRestore: (promise) => (restoreWait = promise),
  };
}

test('EX03 note UI saves explicit input and preserves existing references', async () => {
  const f = await fixture();
  f.click('新規研究');
  f.field('研究テーマ').value = '気温';
  f.field('本人の考察').value = '本人';
  f.field('AIによる考察').value = 'AI';
  await f.click('保存');
  assert.equal(f.stored()[0].theme, '気温');
  assert.equal(f.stored()[0].personalThought, '本人');
  assert.equal(f.stored()[0].aiThought, 'AI');
  assert.deepEqual(f.stored()[0].references, []);
  await f.click('バックアップ出力');
  assert.ok(f.field('バックアップ JSON').value.includes('気温'));
});

test('EX03 note UI preserves draft on save failure and clears on account switch', async () => {
  const f = await fixture();
  f.click('新規研究');
  f.field('研究テーマ').value = '未保存';
  f.field('研究テーマ').events.input();
  f.fail();
  await f.click('保存');
  assert.equal(f.field('研究テーマ').value, '未保存');
  assert.equal(f.stored().length, 0);
  f.switchAccount();
  await f.panel.refresh();
  assert.equal(f.field('研究テーマ').value, '');
  f.panel.dispose();
  assert.equal(f.root.children.length, 0);
});

test('EX03 note reference selection preserves identity and rejects duplicate or foreign scope', async () => {
  const f = await fixture();
  f.click('新規研究');
  f.field('研究テーマ').value = '研究';
  f.field('関連資料検索').value = '電力';
  f.click('資料検索');
  f.click('追加：電力研究');
  f.click('追加：電力研究');
  const foreign = { kind: 'paper', id: 'secret', scope: 'other' };
  assert.equal(f.panel.addReference(foreign), false);
  await f.click('保存');
  const refs = f.stored()[0].references;
  assert.equal(refs.length, 1);
  assert.equal(refs[0].id, 'p');
  assert.equal(refs[0].revision, 'v1');
  f.click('関連解除');
  await f.click('保存');
  assert.deepEqual(f.stored()[0].references, []);
});

test('EX03 restore locks the editor and blocks normal departure until resolved', async () => {
  const f = await fixture();
  f.click('新規研究');
  let finish;
  f.deferRestore(new Promise((resolve) => (finish = resolve)));
  f.field('バックアップ JSON').value = '{}';
  const operation = f.click('追加復元');
  assert.equal(f.field('研究テーマ').disabled, true);
  assert.equal(f.panel.canLeave(), false);
  finish();
  await operation;
  assert.equal(f.field('研究テーマ').disabled, false);
  assert.equal(f.panel.canLeave(), true);
});

test('EX03 pending restore cannot expose stale state after account transition', async () => {
  const f = await fixture();
  f.click('新規研究');
  let finish;
  f.deferRestore(new Promise((resolve) => (finish = resolve)));
  f.field('バックアップ JSON').value = '{}';
  const operation = f.click('追加復元');
  f.switchAccount();
  f.panel.dispose();
  finish();
  await operation;
  assert.equal(f.root.children.length, 0);
});
