const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../../direct414.js'), 'utf8');
const nextQuestion = vm.runInNewContext(source + '\ndirect414NextQuestion', {
  URL,
  location: { href: 'https://example.com/portal/index.html' },
  document: { getElementById: () => null },
});

test('continuous study selects the immediately following unanswered question', () => {
  assert.equal(
    nextQuestion(1, 5, () => false),
    2,
  );
});

test('continuous study skips questions with existing answers', () => {
  assert.equal(
    nextQuestion(1, 6, (q) => [2, 3, 5].includes(q)),
    4,
  );
});

test('continuous study never wraps to earlier questions', () => {
  assert.equal(
    nextQuestion(3, 5, (q) => q >= 4),
    null,
  );
  assert.equal(
    nextQuestion(5, 5, () => false),
    null,
  );
});

test('continuous study rejects invalid question ranges', () => {
  for (const [current, count] of [
    [0, 5],
    [6, 5],
    [1.5, 5],
    [1, 5.5],
    [1, 0],
    ['1', 5],
  ]) {
    assert.equal(
      nextQuestion(current, count, () => false),
      null,
    );
  }
});

test('continuous study checks only later questions until the first missing answer', () => {
  const checked = [];
  assert.equal(
    nextQuestion(2, 10, (q) => {
      checked.push(q);
      return q < 5;
    }),
    5,
  );
  assert.deepEqual(checked, [3, 4, 5]);
});

const scope = 'met|学科専門|60';
const conversation = 'https://chatgpt.com/c/new-answer';

async function receiveRegistration(options = {}) {
  const nodes = new Map();
  const element = () => ({
    value: '',
    hidden: true,
    checked: false,
    textContent: '',
    style: {},
    append() {},
    before() {},
    after() {},
    setAttribute() {},
    addEventListener() {},
  });
  const get = (key) => {
    if (!nodes.has(key)) nodes.set(key, element());
    return nodes.get(key);
  };
  get('auto40').checked = options.autoMove !== false;
  get('status40').textContent = 'saved';
  let continuous;
  let channel;
  let sequence = 0;
  const messages = [];
  const moves = [];
  const answers = new Map([[scope + '|2', [{ url: 'https://chatgpt.com/c/old' }]]]);
  if (options.duplicate) answers.set(scope + '|1', [{ url: conversation }]);
  const sel = { id: 'met', sub: 0, year: '60', q: 1 };
  const state = { sel: { ...sel } };
  const key = (q = state.sel.q) => scope + '|' + q;
  const plan = {
    sel: { ...sel, ...(options.planSelection || {}) },
    rows: (options.rows || [1]).map((n) => ({ n })),
    url: conversation,
  };
  const window = {
    sp414RegistrationBlock: () => '',
    portalDB: { ready: true },
    portalHasDraft: () => Boolean(options.draft),
  };
  let registrations = 0;
  const context = {
    URL,
    location: new URL('https://example.com/portal/index.html'),
    document: {
      getElementById: (id) => (id === 'direct414Receiver' ? null : get(id)),
      createElement: (tag) => {
        const node = element();
        if (tag === 'input') continuous = node;
        return node;
      },
    },
    localStorage: { getItem: () => (options.enabled === false ? 'off' : 'on') },
    crypto: { randomUUID: () => 'test-token-' + ++sequence },
    BroadcastChannel: class {
      constructor() {
        channel = this;
      }
      postMessage(message) {
        messages.push(message);
      }
    },
    window,
    $: get,
    busy40: false,
    state,
    recordKey: key,
    answerEntries: (id) => answers.get(id) || [],
    sp47Conversation: (url) => url,
    sp40Packet: () => ({
      kind: options.kind || 'qual',
      url: conversation,
      meta: { scope },
    }),
    sp40QualPlan: () => plan,
    text417Plan: () => {},
    sp40Register: async () => {
      registrations++;
      if (options.fail) return false;
      if (options.kind !== 'text' && !options.noReadback) {
        for (const row of plan.rows) answers.set(key(row.n), [{ url: conversation }]);
      }
      if (get('auto40').checked) state.sel.q = plan.rows[0].n;
      if (options.disableDuringSave) continuous.checked = false;
      return true;
    },
    sub: () => ({ count: options.count || 5 }),
    sp40Move: (target) => {
      moves.push(target.id);
      state.sel.q = Number(target.id.split('|').at(-1));
    },
  };
  vm.runInNewContext(source, context);
  const request = 'request-123';
  await channel.onmessage({ data: { type: 'discover', request } });
  const offer = messages.at(-1);
  const data = {
    type: 'register',
    request,
    tab: offer.tab,
    challenge: offer.challenge,
    packet: 'mocked-packet',
  };
  await channel.onmessage({ data });
  if (options.replay) await channel.onmessage({ data });
  return { moves, registrations, result: messages.at(-1) };
}

test('direct registration moves only after successful new URL readback', async () => {
  const outcome = await receiveRegistration();
  assert.deepEqual(outcome.moves, [scope + '|3']);
  assert.equal(outcome.result.ok, true);
  assert.match(outcome.result.message, /次の未解説問題/);
});

test('direct registration failure cannot advance the question', async () => {
  const outcome = await receiveRegistration({ fail: true });
  assert.deepEqual(outcome.moves, []);
  assert.equal(outcome.result.ok, false);
});

test('duplicate or missing readback cannot advance the question', async () => {
  for (const options of [{ duplicate: true }, { noReadback: true }]) {
    const outcome = await receiveRegistration(options);
    assert.deepEqual(outcome.moves, []);
  }
});

test('disabled preference or disabled existing auto navigation cannot advance', async () => {
  for (const options of [{ enabled: false }, { autoMove: false }, { disableDuringSave: true }]) {
    assert.deepEqual((await receiveRegistration(options)).moves, []);
  }
});

test('different scope, unrelated question and textbook do not advance', async () => {
  for (const options of [
    { planSelection: { year: '59' } },
    { planSelection: { id: 'other' } },
    { planSelection: { sub: 1 } },
    { rows: [3] },
    { kind: 'text' },
  ]) {
    assert.deepEqual((await receiveRegistration(options)).moves, []);
  }
});

test('multi-question registration skips newly saved questions too', async () => {
  assert.deepEqual((await receiveRegistration({ rows: [1, 3] })).moves, [scope + '|4']);
});

test('no later unanswered question returns success without wrapping', async () => {
  const outcome = await receiveRegistration({ count: 2 });
  assert.deepEqual(outcome.moves, []);
  assert.equal(outcome.result.ok, true);
  assert.match(outcome.result.message, /後続の未解説問題はありません/);
});

test('pending draft blocks registration and replay cannot register twice', async () => {
  const draft = await receiveRegistration({ draft: true });
  assert.equal(draft.registrations, 0);
  assert.equal(draft.result.ok, false);
  const replay = await receiveRegistration({ replay: true });
  assert.equal(replay.registrations, 1);
  assert.deepEqual(replay.moves, [scope + '|3']);
});

function focusFixture(initial = null, brokenStorage = false, canRecord = () => true) {
  const ids = new Map();
  const classes = new Set();
  const stored = [];
  function node() {
    return {
      children: [],
      events: {},
      attributes: {},
      style: {},
      clicks: 0,
      scrolls: 0,
      append(child) {
        this.children.push(child);
      },
      before(child) {
        ids.set(child.id, child);
      },
      setAttribute(name, value) {
        this.attributes[name] = value;
      },
      addEventListener(name, handler) {
        this.events[name] = handler;
      },
      click() {
        this.clicks++;
        this.events.click?.();
      },
      scrollIntoView() {
        this.scrolls++;
      },
    };
  }
  for (const id of ['quickStudyHint', 'openQuestion', 'studyRecord', 'review', 'done'])
    ids.set(id, node());
  const doc = {
    head: node(),
    documentElement: {
      classList: {
        toggle(name, enabled) {
          if (enabled) classes.add(name);
          else classes.delete(name);
        },
      },
    },
    getElementById: (id) => ids.get(id) || null,
    createElement: node,
  };
  const storage = {
    getItem() {
      if (brokenStorage) throw Error('unavailable');
      return initial;
    },
    setItem(key, value) {
      if (brokenStorage) throw Error('unavailable');
      stored.push([key, value]);
    },
  };
  const install = vm.runInNewContext(source + '\ndirect414InstallFocus', {
    URL,
    location: { href: 'https://example.com/portal/index.html' },
    document: { getElementById: () => null },
  });
  const reviewSelections = [];
  let batchRequests = 0;
  install(
    doc,
    storage,
    canRecord,
    (kind) => reviewSelections.push(kind),
    () => batchRequests++,
  );
  const [toggle, shortcuts] = ids.get('direct414FocusControls').children;
  return {
    doc,
    storage,
    ids,
    classes,
    stored,
    install,
    toggle,
    shortcuts,
    reviewSelections,
    batchCount: () => batchRequests,
  };
}

test('focus mode defaults off and is reversible without changing underlying panels', () => {
  const f = focusFixture();
  assert.equal(f.toggle.attributes['aria-pressed'], 'false');
  assert.equal(f.shortcuts.hidden, true);
  f.toggle.click();
  assert.equal(f.classes.has('sp414-qualification-focus'), true);
  assert.equal(f.toggle.attributes['aria-pressed'], 'true');
  assert.equal(f.shortcuts.hidden, false);
  f.toggle.click();
  assert.equal(f.classes.size, 0);
  assert.equal(f.shortcuts.hidden, true);
  assert.deepEqual(
    f.stored.map((entry) => entry[1]),
    ['on', 'off'],
  );
});

test('focus mode restores preference and delegates shortcuts to existing controls', () => {
  const f = focusFixture('on');
  assert.equal(f.toggle.attributes['aria-pressed'], 'true');
  f.shortcuts.children[0].click();
  f.shortcuts.children[1].click();
  assert.equal(f.ids.get('openQuestion').clicks, 1);
  assert.equal(f.ids.get('studyRecord').scrolls, 1);
});

test('focus mode is idempotent and hides only the approved analysis sections', () => {
  const f = focusFixture('on');
  f.install(f.doc, f.storage);
  assert.equal(f.doc.head.children.length, 1);
  const css = f.doc.head.children[0].textContent;
  assert.match(css, /#recommendPanel/);
  assert.match(css, /#v15Dashboard/);
  assert.doesNotMatch(css, /#(?:answerPanel|studyRecord|studyPrompt|studySource|global40)/);
});

test('focus mode works for the session when preference storage is unavailable', () => {
  const f = focusFixture(null, true);
  assert.equal(f.toggle.attributes['aria-pressed'], 'false');
  f.toggle.click();
  assert.equal(f.toggle.attributes['aria-pressed'], 'true');
  f.toggle.click();
  assert.equal(f.toggle.attributes['aria-pressed'], 'false');
});

test('quick review and understood actions delegate only the explicitly selected status', () => {
  const f = focusFixture('on');
  f.shortcuts.children[2].click();
  assert.equal(f.ids.get('review').clicks, 1);
  assert.equal(f.ids.get('done').clicks, 0);
  f.shortcuts.children[3].click();
  assert.equal(f.ids.get('review').clicks, 1);
  assert.equal(f.ids.get('done').clicks, 1);
});

test('record shortcuts refuse to run while the existing save guard blocks', () => {
  const f = focusFixture('on', false, () => false);
  f.shortcuts.children[2].click();
  f.shortcuts.children[3].click();
  assert.equal(f.ids.get('review').clicks, 0);
  assert.equal(f.ids.get('done').clicks, 0);
  f.shortcuts.children[0].click();
  assert.equal(f.ids.get('openQuestion').clicks, 1);
});

test('hidden shortcuts do not perform actions even if programmatically triggered', () => {
  const f = focusFixture();
  for (const button of f.shortcuts.children) button.click();
  for (const id of ['openQuestion', 'review', 'done']) assert.equal(f.ids.get(id).clicks, 0);
  assert.equal(f.ids.get('studyRecord').scrolls, 0);
});

test('disabled or missing original record controls cannot be bypassed', () => {
  const f = focusFixture('on');
  f.ids.get('review').disabled = true;
  f.ids.delete('done');
  f.shortcuts.children[2].click();
  f.shortcuts.children[3].click();
  assert.equal(f.ids.get('review').clicks, 0);
});

const reviewQuestion = vm.runInNewContext(source + '\ndirect414ReviewQuestion', {
  URL,
  location: { href: 'https://example.com/portal/index.html' },
  document: { getElementById: () => null },
});

test('review navigation selects the next matching question and wraps once', () => {
  assert.equal(
    reviewQuestion(2, 5, (q) => q === 4),
    4,
  );
  assert.equal(
    reviewQuestion(5, 5, (q) => q === 1),
    1,
  );
});

test('review navigation never selects the current question or an invalid range', () => {
  assert.equal(
    reviewQuestion(2, 5, (q) => q === 2),
    null,
  );
  assert.equal(
    reviewQuestion(1, 1, () => true),
    null,
  );
  assert.equal(
    reviewQuestion(0, 5, () => true),
    null,
  );
  assert.equal(
    reviewQuestion(1, 201, () => true),
    null,
  );
  assert.equal(
    reviewQuestion(1, 2.5, () => true),
    null,
  );
});

test('review navigation inspects each other question at most once', () => {
  const checked = [];
  assert.equal(
    reviewQuestion(3, 5, (q) => {
      checked.push(q);
      return false;
    }),
    null,
  );
  assert.deepEqual(checked, [4, 5, 1, 2]);
});

test('focus review shortcuts distinguish unread from review and obey the save guard', () => {
  const f = focusFixture('on');
  f.shortcuts.children[4].click();
  f.shortcuts.children[5].click();
  assert.deepEqual(f.reviewSelections, ['unseen', 'review']);
  const blocked = focusFixture('on', false, () => false);
  blocked.shortcuts.children[4].click();
  blocked.shortcuts.children[5].click();
  assert.deepEqual(blocked.reviewSelections, []);
});

const batchQuestions = vm.runInNewContext(source + '\ndirect414BatchQuestions', {
  URL,
  location: { href: 'https://example.com/portal/index.html' },
  document: { getElementById: () => null },
});

test('batch requests select up to three unanswered questions, including current', () => {
  assert.equal(JSON.stringify(batchQuestions(2, 9, (q) => q === 3)), '[2,4,5]');
  assert.equal(JSON.stringify(batchQuestions(8, 9, () => false)), '[8,9]');
});

test('batch requests skip existing explanations and never wrap', () => {
  assert.equal(JSON.stringify(batchQuestions(4, 5, () => true)), '[]');
  assert.equal(JSON.stringify(batchQuestions(5, 5, () => false)), '[5]');
});

test('batch requests reject unknown and out-of-range counts', () => {
  for (const [current, count] of [
    [1, 0],
    [0, 5],
    [2, 1],
    [1, 201],
    [1, 2.5],
  ]) {
    assert.equal(JSON.stringify(batchQuestions(current, count, () => false)), '[]');
  }
});

test('batch shortcut requires enabled focus and a passing save guard', () => {
  const enabled = focusFixture('on');
  enabled.shortcuts.children[6].click();
  assert.equal(enabled.batchCount(), 1);
  const blocked = focusFixture('on', false, () => false);
  blocked.shortcuts.children[6].click();
  assert.equal(blocked.batchCount(), 0);
  const hidden = focusFixture();
  hidden.shortcuts.children[6].click();
  assert.equal(hidden.batchCount(), 0);
});
