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

test('dashboard deployment snapshot contains the exact diagnostic handler', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const source = fs.readFileSync(
    path.join(root, 'supabase/functions/nexus-ai-insight/index.ts'),
    'utf8',
  );
  const snapshot = fs.readFileSync(path.join(root, 'docs/nexus-ai-insight-dashboard.txt'), 'utf8');
  const handler = source
    .split('\n')
    .filter((line) => !line.startsWith('import '))
    .join('\n')
    .trim();
  assert.ok(snapshot.includes(handler));
  for (const stage of [
    'quota_request',
    'quota_response',
    'provider_request',
    'provider_response',
    'output_json',
    'output_contract',
  ]) {
    assert.ok(source.includes("stage = '" + stage + "'"));
  }
  assert.ok(source.includes("console.warn('nexus_ai_failure_stage', stage)"));
  assert.ok(source.includes("error: 'ai_unavailable', stage"));
});

test('world request schema matches profile and input IDs without mutating common contract', async () => {
  const { makeGeminiBody } = await import('../supabase/functions/nexus-ai-insight/contract.mjs');
  const before = JSON.stringify(contract);
  const schema = makeGeminiBody(contract, { series: [{ id: 'S1' }] }).generationConfig
    .responseJsonSchema;
  const sections = schema.properties.sections;
  assert.equal(sections.maxItems, 5);
  assert.deepEqual(sections.items.properties.kind.enum, contract.profiles.world_insight.order);
  assert.deepEqual(sections.items.properties.evidenceIds.items.enum, ['S1']);
  assert.equal(sections.items.properties.text.maxLength, 240);
  assert.equal(JSON.stringify(contract), before);
});

test('strict output failures are classified without leaking arbitrary exception text', async () => {
  const { validateOutput, outputContractReason } =
    await import('../supabase/functions/nexus-ai-insight/contract.mjs');
  const profile = contract.profiles.world_insight;
  const input = { series: [{ id: 'S1' }] };
  const good = { kind: 'conclusion', text: '気温低下。', evidenceIds: ['S1'], emphasis: [] };
  assert.deepEqual(validateOutput({ sections: [good] }, input, profile), [good]);
  const cases = [
    [null, 'output_shape'],
    [{ sections: [] }, 'section_count'],
    [{ sections: [good, good] }, 'section_order'],
    [{ sections: [{ ...good, text: '不正\n改行' }] }, 'section_text'],
    [{ sections: [{ ...good, evidenceIds: ['S99'] }] }, 'evidence_ids'],
    [{ sections: [{ ...good, kind: 'fact', evidenceIds: [] }] }, 'fact_evidence'],
    [
      { sections: [{ ...good, emphasis: [{ phrase: '存在しない語', kind: 'important' }] }] },
      'emphasis_phrase',
    ],
    [
      {
        sections: [
          { ...good, text: 'あ'.repeat(130) },
          { ...good, kind: 'fact', text: 'い'.repeat(130) },
        ],
      },
      'total_text_length',
    ],
    [{ sections: [{ ...good, kind: 'fact' }] }, 'required_section'],
  ];
  for (const [raw, reason] of cases) {
    assert.throws(
      () => validateOutput(raw, input, profile),
      (error) => outputContractReason(error) === reason,
    );
  }
  assert.equal(outputContractReason(new Error('private data')), 'unknown_output_error');
});
