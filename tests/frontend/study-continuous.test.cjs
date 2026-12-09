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
  assert.equal(nextQuestion(1, 5, () => false), 2);
});

test('continuous study skips questions with existing answers', () => {
  assert.equal(nextQuestion(1, 6, (q) => [2, 3, 5].includes(q)), 4);
});

test('continuous study never wraps to earlier questions', () => {
  assert.equal(nextQuestion(3, 5, (q) => q >= 4), null);
  assert.equal(nextQuestion(5, 5, () => false), null);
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
    assert.equal(nextQuestion(current, count, () => false), null);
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
  for (const options of [
    { enabled: false },
    { autoMove: false },
    { disableDuringSave: true },
  ]) {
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
