const test = require('node:test');
const assert = require('node:assert/strict');
const contract = require('./cloud-prompt-contract.v1.json');
test('cloud observation contract uses real series IDs and rejects forged evidence', async () => {
  const { validateInput, validateOutput, makeGeminiBody } =
    await import('../supabase/functions/nexus-ai-insight/contract.mjs');
  const raw = {
    title: '架空の気温',
    style: 'line',
    period: 'day',
    start: '2026-12-01',
    end: '2026-12-02',
    series: [
      {
        role: 'primary',
        name: '気温',
        unit: '℃',
        source: '合成試験',
        kind: 'OBS',
        location: '試験地点',
        model: '',
        snapshot: '',
        context: '',
        points: [
          ['2026-12-01', 5],
          ['2026-12-02', 3],
        ],
      },
    ],
  };
  const input = validateInput(raw);
  assert.equal(input.series[0].id, 'S1');
  const result = {
    sections: [
      {
        kind: 'conclusion',
        text: '気温低下。',
        evidenceIds: ['S1'],
        emphasis: [{ phrase: '気温低下', kind: 'important' }],
      },
    ],
  };
  assert.deepEqual(validateOutput(result, input, contract.profiles.world_insight), result.sections);
  assert.throws(() =>
    validateOutput(
      { sections: [{ ...result.sections[0], evidenceIds: ['S99'] }] },
      input,
      contract.profiles.world_insight,
    ),
  );
  assert.throws(() =>
    validateInput({ ...raw, series: [{ ...raw.series[0], points: [['2026-12-01', '5']] }] }),
  );
  assert.ok(
    makeGeminiBody(contract, input).systemInstruction.parts[0].text.includes(contract.systemPrompt),
  );
});
