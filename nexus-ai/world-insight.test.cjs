'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateInsightRequest,
  makeInsightPayload,
  validateInsightResult,
} = require('./world-insight.cjs');

const model = 'qwen3:8b';
function sample() {
  return {
    model,
    title: '平均気温',
    style: 'line',
    period: 'day',
    start: '2026-12-08',
    end: '2026-12-09',
    series: [
      {
        name: '平均気温',
        unit: '℃',
        source: 'fixture',
        kind: 'FCST',
        location: '大阪',
        model: 'fixture',
        snapshot: '2026-12-08',
        context: '',
        points: [
          ['2026-12-08', 17.242],
          ['2026-12-09', 13.063],
        ],
      },
    ],
  };
}

test('scientific prompt distinguishes forecast and requests short inference', () => {
  const input = validateInsightRequest(sample(), model);
  const payload = makeInsightPayload(input);
  assert.equal(payload.stream, false);
  assert.match(payload.messages[0].content, /数値の復唱、用語定義、数式、資格解説は禁止/);
  assert.equal(JSON.parse(payload.messages[1].content).series[0].kind, 'FCST');
});

test('reject missing, duplicate, nonfinite and out-of-range points', () => {
  for (const points of [
    [],
    [
      ['2026-12-08', 1],
      ['2026-12-08', 2],
    ],
    [['2026-12-08', NaN]],
    [['2026-12-10', 3]],
  ]) {
    const input = sample();
    input.series[0].points = points;
    assert.throws(() => validateInsightRequest(input, model));
  }
});

test('accept a short hypothesis and exact emphasis', () => {
  const lines = [{ text: '寒気流入の可能性がある。', emphasis: '寒気流入', role: 'hypothesis' }];
  assert.deepEqual(validateInsightResult({ lines }), { lines });
});

test('reject ungrounded emphasis, HTML, and excessive output', () => {
  const line = {
    text: '寒気流入の可能性がある。',
    emphasis: '寒気流入',
    role: 'hypothesis',
  };
  for (const lines of [
    [{ ...line, emphasis: '別の語句' }],
    [{ ...line, text: '<script>' }],
    Array(6).fill(line),
    Array(3).fill({ ...line, text: 'あ'.repeat(100), emphasis: '' }),
  ]) {
    assert.throws(() => validateInsightResult({ lines }));
  }
});

test('reject impossible dates and unknown observation provenance', () => {
  const badDate = sample();
  badDate.start = '2026-11-31';
  assert.throws(() => validateInsightRequest(badDate, model));
  const badKind = sample();
  badKind.series[0].kind = 'UNKNOWN';
  assert.throws(() => validateInsightRequest(badKind, model));
});

test('related data cannot replace the primary chart', () => {
  const input = sample();
  input.series[0].role = 'related';
  assert.throws(() => validateInsightRequest(input, model));
});


test('accept a sourced textual event without interpreting it as a measured number', () => {
  const input = sample();
  input.style = 'event';
  input.series[0].valueType = 'text';
  input.series[0].points = [['2026-12-09', '流星群の極大予報 23:00頃 JST']];
  const result = validateInsightRequest(input, model);
  assert.equal(result.series[0].valueType, 'text');
  assert.equal(result.series[0].kind, 'FCST');
  assert.equal(result.series[0].points[0][1], '流星群の極大予報 23:00頃 JST');
});

test('reject unsourced text, numeric chart text and excessively long event text', () => {
  const input = sample();
  input.series[0].valueType = 'text';
  input.series[0].points = [['2026-12-09', 'event']];
  assert.throws(() => validateInsightRequest(input, model));
  input.style = 'event';
  input.series[0].source = '';
  assert.throws(() => validateInsightRequest(input, model));
  input.series[0].source = 'fixture';
  input.series[0].points[0][1] = 'a'.repeat(501);
  assert.throws(() => validateInsightRequest(input, model));
});
