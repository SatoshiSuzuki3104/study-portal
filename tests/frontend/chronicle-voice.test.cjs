const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const elements = new Map();
const context = vm.createContext({
  crypto: require('node:crypto').webcrypto,
  TextEncoder,
  $: (id) => {
    if (!elements.has(id)) {
      elements.set(id, { replaceChildren() {}, addEventListener() {} });
    }
    return elements.get(id);
  },
  Option: function Option() {},
});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../diary418.js'), 'utf8'), context);
test('diary prompt includes confirmed voice or typed notes without requesting re-entry', () => {
  const notes = '今日は設備の勉強をした。\n散歩もした。';
  const result = context.diary418Prompt('2026-12-09', notes, ['学習項目']);
  assert.ok(result.includes(JSON.stringify(notes)));
  assert.ok(result.includes('再入力を要求せず'));
  assert.ok(result.includes('学習項目'));
  assert.ok(result.includes('STUDY_PORTAL_DIARY_META'));
  assert.ok(!result.includes('この下に今日の出来事・感想をマイクで自由に入力してください。'));
});

test('empty diary notes preserve the existing ChatGPT voice-input flow', () => {
  const result = context.diary418Prompt('2026-12-09', '   ', []);
  assert.ok(result.includes('まだ入力が無い場合'));
  assert.ok(result.includes('この下に今日の出来事・感想をマイクで自由に入力してください。'));
});

test('diary prompt blocks a draft associated with a different date', () => {
  const date = elements.get('diary418Date');
  date.value = '2026-12-09';
  elements.set('diary418Include', { checked: false });
  elements.set('diary418VoiceNotes', {
    value: '昨日の記録',
    dataset: { date: '2026-12-08' },
  });
  try {
    assert.throws(() => context.diary418BuildPrompt(), /記述対象日と選択日が異なります/);
    elements.get('diary418VoiceNotes').dataset.date = '2026-12-09';
    assert.ok(context.diary418BuildPrompt().includes('昨日の記録'));
  } finally {
    elements.delete('diary418VoiceNotes');
    elements.delete('diary418Include');
  }
});
