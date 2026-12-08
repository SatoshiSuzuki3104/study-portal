'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '..', 'memory.js'), 'utf8');
function load(options = {}) {
  const window = { addEventListener() {}, ...options.window };
  const document = {
    hidden: false,
    addEventListener() {},
    getElementById: () => null,
    ...options.document,
  };
  const context = vm.createContext({ window, document, ...options.context });
  vm.runInContext(
    source.slice(0, source.indexOf('/* Study Portal:')) +
      '\nthis.voice = nexusVoicePractice; this.digits = nexusVoiceDigits; this.normalize = nexusVoiceNormalize; this.grade = nexusVoiceGrade;',
    context,
  );
  return context;
}
test('Japanese digits and unknown input', () => {
  const c = load();
  assert.equal(c.digits('１、二 さん ４'), '1234');
  assert.equal(c.digits('なな、きゅう、ゼロ'), '790');
  assert.equal(c.digits('十'), null);
  assert.equal(c.digits(''), null);
  assert.equal(c.normalize('Ａ、B。'), 'AB');
});
test('unsupported recognition does not start or fall back to a remote service', () => {
  let started = false;
  class Remote {
    start() {
      started = true;
    }
  }
  const c = load({ window: { SpeechRecognition: Remote } });
  assert.equal(
    c.voice.start({ value: '' }, () => {}),
    false,
  );
  assert.equal(started, false);
});
test('local microphone writes final results, blocks overlap and ignores stale events', () => {
  let instance;
  class Local {
    constructor() {
      this.processLocally = false;
      instance = this;
    }
    start() {}
    stop() {
      this.onend();
    }
    abort() {}
  }
  const c = load({ window: { SpeechRecognition: Local } });
  const target = { value: '' };
  assert.equal(
    c.voice.start(target, () => {}),
    true,
  );
  assert.equal(instance.processLocally, true);
  assert.equal(
    c.voice.start({ value: '' }, () => {}),
    false,
  );
  const r = [{ transcript: '一二三' }];
  r.isFinal = true;
  instance.onresult({ resultIndex: 0, results: [r] });
  assert.equal(target.value.trim(), '一二三');
  c.voice.cancel();
  instance.onresult({ resultIndex: 0, results: [r] });
  assert.equal(target.value.trim(), '一二三');
  c.voice.setOralActive(true);
  assert.equal(
    c.voice.start(target, () => {}),
    false,
  );
});
test('AI response is validated and uncertainty is not scored', async () => {
  let response = {
    model: 'qwen3:8b',
    version: '1.0.0',
    uncertain: false,
    items: [{ id: 1, score: 2, evidence: '照合', feedback: 'ok' }],
  };
  const c = load({
    document: {
      getElementById: (id) => ({ value: id === 'nexusVoiceModel' ? 'qwen3:8b' : 'a'.repeat(64) }),
    },
    context: {
      fetch: async (url, opts) => {
        assert.equal(url, 'http://127.0.0.1:8765/v1/grade');
        assert.equal(opts.redirect, 'error');
        return { ok: true, json: async () => response };
      },
    },
  });
  assert.equal((await c.grade('質問', ['照合'], '照合します')).items[0].score, 2);
  response = { ...response, uncertain: true };
  await assert.rejects(c.grade('質問', ['照合'], '照合します'));
  response = {
    ...response,
    uncertain: false,
    items: [{ id: 1, score: 2, evidence: '架空', feedback: 'ok' }],
  };
  await assert.rejects(c.grade('質問', ['照合'], '照合します'));
});
