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

test('interim recognition enters answer immediately and is replaced without duplicates', () => {
  let instance;
  class Local {
    constructor() {
      this.processLocally = false;
      instance = this;
    }
    start() {}
    abort() {}
  }
  const c = load({ window: { SpeechRecognition: Local } });
  const target = { value: '先に入力' };
  const statuses = [];
  assert.equal(
    c.voice.start(target, (s) => statuses.push(s)),
    true,
  );
  assert.equal(instance.interimResults, true);
  instance.onaudiostart();
  assert.match(statuses.at(-1), /マイク接続済み/);
  const item = (transcript, isFinal) => Object.assign([{ transcript }], { isFinal });
  instance.onresult({ results: [item('こんにちは', false)] });
  assert.match(statuses.at(-1), /未確定/);
  assert.equal(target.value, '先に入力 こんにちは');
  instance.onresult({ results: [item('こんにちは', true), item('世界', false)] });
  assert.equal(target.value, '先に入力 こんにちは 世界');
  instance.onresult({ results: [item('こんにちは', true), item('世界', true)] });
  assert.equal(target.value, '先に入力 こんにちは 世界');
  instance.onresult({ results: [item('こんにちは', true), item('世界', true)] });
  assert.equal(target.value, '先に入力 こんにちは 世界');
  instance.onend();
  assert.equal(c.voice.busy(), false);
});
test('standard recognition requires explicit permission and permitted synthetic practice', () => {
  let starts = 0,
    prompts = 0,
    allow = false,
    instance;
  class Remote {
    constructor() {
      instance = this;
    }
    start() {
      starts++;
    }
    abort() {}
  }
  const c = load({
    window: {
      SpeechRecognition: Remote,
      confirm: () => {
        prompts++;
        return allow;
      },
    },
  });
  const target = { value: '' };
  assert.equal(
    c.voice.start(target, () => {}, { remote: true }),
    false,
  );
  assert.equal(prompts, 0);
  assert.equal(
    c.voice.start(target, () => {}, { remote: true, allowRemote: true }),
    false,
  );
  assert.equal(starts, 0);
  allow = true;
  assert.equal(
    c.voice.start(target, () => {}, { remote: true, allowRemote: true }),
    true,
  );
  assert.equal(starts, 1);
  assert.equal('processLocally' in instance, false);
  c.voice.cancel();
});
test('microphone errors show specific cause and release session', () => {
  let instance;
  class Local {
    constructor() {
      this.processLocally = false;
      instance = this;
    }
    start() {}
  }
  const c = load({ window: { SpeechRecognition: Local } });
  const statuses = [],
    ended = [];
  assert.equal(
    c.voice.start({ value: '' }, (s) => statuses.push(s), { ended: (ok) => ended.push(ok) }),
    true,
  );
  instance.onerror({ error: 'language-not-supported' });
  assert.match(statuses.at(-1), /言語パック/);
  assert.equal(c.voice.busy(), false);
  assert.deepEqual(ended, [false]);
});

test('iPhone standard recognition uses a single utterance and a hung stop can recover', () => {
  let instance,
    nextId = 0;
  const timers = new Map();
  class Remote {
    constructor() {
      instance = this;
    }
    start() {}
    stop() {}
    abort() {
      this.aborted = true;
    }
  }
  const c = load({
    window: {
      navigator: { userAgent: 'iPhone' },
      SpeechRecognition: Remote,
      confirm: () => true,
      setTimeout: (fn) => {
        timers.set(++nextId, fn);
        return nextId;
      },
      clearTimeout: (id) => timers.delete(id),
    },
  });
  const statuses = [];
  assert.equal(
    c.voice.start({ value: '' }, (s) => statuses.push(s), { remote: true, allowRemote: true }),
    true,
  );
  assert.equal(instance.continuous, false);
  instance.onstart();
  c.voice.finish();
  assert.equal(timers.size, 1);
  [...timers.values()][0]();
  assert.equal(instance.aborted, true);
  assert.equal(c.voice.busy(), false);
  assert.match(statuses.at(-1), /解放/);
  assert.equal(
    c.voice.start({ value: '' }, (s) => statuses.push(s), { remote: true, allowRemote: true }),
    true,
  );
  [...timers.values()][0]();
  assert.equal(c.voice.busy(), false);
  assert.match(statuses.at(-1), /応答がありません/);
});

test('stop watchdog survives late results and repeated stop releases immediately', () => {
  let instance,
    nextId = 0;
  const timers = new Map();
  class Local {
    constructor() {
      instance = this;
      this.processLocally = false;
    }
    start() {}
    stop() {}
    abort() {
      this.aborted = true;
    }
  }
  const c = load({
    window: {
      SpeechRecognition: Local,
      setTimeout: (fn) => {
        timers.set(++nextId, fn);
        return nextId;
      },
      clearTimeout: (id) => timers.delete(id),
    },
  });
  const target = { value: '' },
    statuses = [],
    ended = [];
  c.voice.start(target, (s) => statuses.push(s), { ended: (ok) => ended.push(ok) });
  instance.onstart();
  c.voice.finish();
  const timerId = [...timers.keys()][0];
  const item = Object.assign([{ transcript: '確定' }], { isFinal: true });
  instance.onresult({ results: [item] });
  instance.onaudiostart();
  assert.equal([...timers.keys()][0], timerId);
  assert.equal(target.value, '確定');
  assert.match(statuses.at(-1), /終了中/);
  c.voice.finish();
  assert.equal(c.voice.busy(), false);
  assert.equal(instance.aborted, true);
  assert.equal(timers.size, 0);
  assert.deepEqual(ended, [false]);
  instance.onend();
  assert.deepEqual(ended, [false]);
});
test('cancel during pending permission and wrong-owner stop are safe', () => {
  let instance;
  class Local {
    constructor() {
      instance = this;
      this.processLocally = false;
    }
    start() {}
    abort() {
      this.aborted = true;
    }
  }
  const c = load({ window: { SpeechRecognition: Local } });
  const owner = {},
    target = { value: '' };
  c.voice.start(target, () => {}, { owner });
  assert.equal(
    c.voice.finish(() => {}, {}),
    false,
  );
  assert.equal(c.voice.busy(), true);
  assert.equal(
    c.voice.finish(() => {}, owner),
    true,
  );
  assert.equal(instance.aborted, true);
  assert.equal(c.voice.busy(), false);
  instance.onstart();
  assert.equal(c.voice.busy(), false);
});
test('manual correction prevents old microphone results overwriting answer', () => {
  let instance, listener;
  class Local {
    constructor() {
      instance = this;
      this.processLocally = false;
    }
    start() {}
    abort() {}
  }
  const c = load({ window: { SpeechRecognition: Local } });
  const target = {
    value: '',
    addEventListener: (name, fn) => {
      listener = fn;
    },
    removeEventListener: () => {},
  };
  c.voice.start(target, () => {});
  target.value = '手入力';
  listener();
  instance.onresult({ results: [Object.assign([{ transcript: '古い結果' }], { isFinal: true })] });
  assert.equal(target.value, '手入力');
  assert.equal(c.voice.busy(), false);
});

test('personal recognition requires explicit consent and uses the private-content warning', () => {
  let started = 0,
    message = '';
  class Remote {
    start() {
      started++;
    }
  }
  const c = load({
    window: {
      SpeechRecognition: Remote,
      confirm: (s) => {
        message = s;
        return false;
      },
    },
  });
  assert.equal(
    c.voice.start({ value: '' }, () => {}, { remote: true, allowRemote: true, sensitive: true }),
    false,
  );
  assert.equal(started, 0);
  assert.match(message, /個人情報/);
});

test('interim-only text survives stop, empty results, errors, and restart without duplication', () => {
  let instance;
  class Local {
    constructor() {
      instance = this;
      this.processLocally = false;
    }
    start() {
      this.onstart();
    }
    stop() {
      this.onend();
    }
    abort() {}
  }
  const c = load({ window: { SpeechRecognition: Local } });
  const target = { value: '既存' },
    statuses = [];
  const item = (transcript, isFinal) => Object.assign([{ transcript }], { isFinal });
  const start = () => c.voice.start(target, (s) => statuses.push(s));
  assert.equal(start(), true);
  instance.onresult({ results: [item('電気', false)] });
  assert.equal(target.value, '既存 電気');
  instance.onresult({ results: [item('電気設備', false)] });
  assert.equal(target.value, '既存 電気設備');
  instance.onresult({ results: [] });
  assert.equal(target.value, '既存 電気設備');
  c.voice.finish();
  assert.equal(target.value, '既存 電気設備');
  assert.match(statuses.at(-1), /残しました/);
  assert.equal(start(), true);
  instance.onresult({ results: [item('点検', true), item('報告', false)] });
  instance.onresult({ results: [item('点検', true)] });
  assert.equal(target.value, '既存 電気設備 点検 報告');
  instance.onerror({ error: 'network' });
  assert.equal(target.value, '既存 電気設備 点検 報告');
  assert.equal(start(), true);
  instance.onresult({ results: [item('完了', false)] });
  c.voice.cancel();
  assert.equal(target.value, '既存 電気設備 点検 報告 完了');
  assert.equal(c.voice.busy(), false);
});
test('final replacement corrects provisional text without appending it twice', () => {
  let instance;
  class Local {
    constructor() {
      instance = this;
      this.processLocally = false;
    }
    start() {}
    abort() {}
  }
  const c = load({ window: { SpeechRecognition: Local } });
  const target = { value: '' };
  const item = (transcript, isFinal) => Object.assign([{ transcript }], { isFinal });
  c.voice.start(target, () => {});
  instance.onresult({ results: [item('変電', false), item('所', false)] });
  assert.equal(target.value, '変電 所');
  instance.onresult({ results: [item('変電所', true)] });
  assert.equal(target.value, '変電所');
  instance.onend();
  assert.equal(target.value, '変電所');
});

test('practice consent is scoped to the current page and never bypasses personal consent', () => {
  let prompts = 0,
    starts = 0;
  class Remote {
    start() {
      starts++;
    }
    abort() {}
  }
  const c = load({ window: { SpeechRecognition: Remote, confirm: () => ++prompts === 1 } });
  assert.equal(c.voice.authorizePractice(), true);
  assert.equal(c.voice.authorizePractice(), true);
  assert.equal(prompts, 1);
  assert.equal(
    c.voice.start({ value: '' }, () => {}, {
      remote: true,
      allowRemote: true,
      practiceSession: true,
    }),
    true,
  );
  c.voice.cancel();
  assert.equal(
    c.voice.start({ value: '' }, () => {}, {
      remote: true,
      allowRemote: true,
      practiceSession: true,
      sensitive: true,
    }),
    false,
  );
  assert.equal(prompts, 2);
  assert.equal(starts, 1);
});
