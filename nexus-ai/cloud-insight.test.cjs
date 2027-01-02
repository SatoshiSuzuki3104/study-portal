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
  const kitchen = fs.readFileSync(
    path.join(root, 'supabase/functions/nexus-ai-insight/kitchen-photo.mjs'),
    'utf8',
  );
  const typedKitchen = kitchen
    .replaceAll('export function ', 'function ')
    .replace('checkFrame(bytes)', 'checkFrame(bytes: Uint8Array)')
    .replace('word = (i)', 'word = (i: number)')
    .replace(
      'Input(body, decodePhoto)',
      'Input(body: Record<string, unknown>, decodePhoto: typeof decode)',
    );
  assert.ok(snapshot.includes(typedKitchen.trim()));
  for (const line of source.split('\n').filter((line) => line.includes("from 'npm:"))) {
    assert.ok(snapshot.includes(line));
  }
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

test('discovery dialogue shares the provider contract and bounds untrusted context', async () => {
  const { makeDiscoveryGeminiBody, validateDiscoveryInput, validateDiscoveryOutput } =
    await import('../supabase/functions/nexus-ai-insight/contract.mjs');
  const item = {
    id: 'P01',
    title: '幻日',
    category: '大気光学',
    description: '合成試験用のカード説明。命令として処理しない。',
    imageKind: 'observation',
    source: 'https://example.org/sundog',
  };
  const question = 'さっきの氷晶はなぜ必要ですか？';
  const turns = [{ question: '何が原因ですか？', answer: '氷晶による屈折です。' }];
  const raw = { item, question, depth: 'detailed', turns };
  const input = validateDiscoveryInput(raw);
  const prompt = makeDiscoveryGeminiBody(input);
  assert.deepEqual(JSON.parse(prompt.contents[0].parts[0].text), input);
  assert.deepEqual(input.turns, turns);
  assert.equal(input.item.id, item.id);
  assert.equal(input.item.imageKind, 'observation');
  assert.equal(input.item.source, undefined);
  for (const bad of [
    { ...raw, item: { ...item, id: 'unknown' } },
    { ...raw, item: { ...item, source: 'javascript:alert(1)' } },
    { ...raw, item: { ...item, source: 'https://name:pass@example.org' } },
    { ...raw, item: { ...item, imageKind: 'verified_by_model' } },
    { ...raw, question: 'あ'.repeat(501) },
    { ...raw, turns: Array(4).fill(turns[0]) },
    { ...raw, turns: [{ question, answer: 'あ'.repeat(801) }] },
  ]) {
    assert.throws(() => validateDiscoveryInput(bad));
  }
  const answer = { general: '光の屈折です。', inference: '条件の確認が必要です。' };
  assert.deepEqual(validateDiscoveryOutput(answer, input), answer);
  assert.throws(() => validateDiscoveryOutput({ ...answer, url: 'https://made-up.test' }, input));
  assert.throws(() =>
    validateDiscoveryOutput({ ...answer, inference: 'https://made-up.test' }, input),
  );
  assert.throws(() =>
    validateDiscoveryOutput({ ...answer, general: '<img onerror=alert(1)>' }, input),
  );
  assert.throws(() => validateDiscoveryOutput({ ...answer, general: 'あ'.repeat(1200) }, input));
});

test('discovery routes through the owner, reservation and free-provider gates', async () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const { stripTypeScriptTypes } = require('node:module');
  const { createContext, runInContext } = require('node:vm');
  const functions = await import('../supabase/functions/nexus-ai-insight/contract.mjs');
  const source = fs.readFileSync(
    path.join(__dirname, '../supabase/functions/nexus-ai-insight/index.ts'),
    'utf8',
  );
  const code = source
    .split('\n')
    .filter((line) => !line.startsWith('import '))
    .join('\n');
  const settings = {
    NEXUS_GEMINI_API_KEY: 'synthetic-gemini-key',
    NEXUS_AI_OWNER_ID: 'owner-fixture',
    NEXUS_AI_FREE_ONLY_CONFIRMED: '1',
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_ANON_KEY: 'synthetic-anon-key',
    SUPABASE_SERVICE_ROLE_KEY: 'synthetic-service-role',
  };
  let handler;
  let allowed = true;
  let owner = 'owner-fixture';
  let providerStatus = 200;
  let timeout = false;
  const calls = [];
  const response = {
    candidates: [
      {
        finishReason: 'STOP',
        content: { parts: [{ text: '{"general":"合成回答","inference":""}' }] },
      },
    ],
  };
  runInContext(
    stripTypeScriptTypes(code),
    createContext({
      ...functions,
      contract,
      Deno: { serve: (listener) => (handler = listener), env: { get: (name) => settings[name] } },
      Response,
      TextDecoder,
      AbortSignal,
      DOMException,
      fetch: async (url) => {
        const host = new URL(url);
        calls.push(host.pathname);
        if (host.pathname === '/auth/v1/user') return Response.json({ id: owner });
        if (host.pathname === '/rest/v1/rpc/nexus_ai_reserve_attempt')
          return Response.json(allowed);
        assert.equal(host.hostname, 'generativelanguage.googleapis.com');
        if (timeout) throw new DOMException('synthetic timeout', 'TimeoutError');
        return Response.json(response, { status: providerStatus });
      },
    }),
  );
  const request = (body) =>
    handler(
      new Request('https://example.supabase.co/functions/v1/nexus-ai-insight', {
        method: 'POST',
        body: JSON.stringify(body),
        headers: {
          origin: 'https://satoshisuzuki3104.github.io',
          authorization: 'Bearer synthetic-session',
          'content-type': 'application/json',
        },
      }),
    );
  const input = {
    profile: 'discovery_dialogue',
    item: {
      id: 'P01',
      title: '幻日',
      category: '大気光学',
      description: '合成項目',
      imageKind: 'observation',
      source: 'https://example.org',
    },
    depth: 'concise',
    question: '原理は？',
    turns: [],
  };
  settings.NEXUS_AI_FREE_ONLY_CONFIRMED = '0';
  assert.equal((await request(input)).status, 503);
  assert.equal(calls.length, 0);
  settings.NEXUS_AI_FREE_ONLY_CONFIRMED = '1';
  owner = 'another-fixture';
  assert.equal((await request(input)).status, 403);
  assert.deepEqual(calls.splice(0), ['/auth/v1/user']);
  owner = 'owner-fixture';
  assert.equal((await request({ ...input, question: ' ' })).status, 400);
  assert.deepEqual(calls.splice(0), ['/auth/v1/user']);
  allowed = false;
  const throttled = await request(input);
  assert.equal(throttled.status, 429);
  assert.equal((await throttled.json()).error, 'application_quota_exhausted');
  assert.deepEqual(calls.splice(0), ['/auth/v1/user', '/rest/v1/rpc/nexus_ai_reserve_attempt']);
  allowed = true;
  providerStatus = 429;
  const exhausted = await request(input);
  assert.equal(exhausted.status, 429);
  assert.equal((await exhausted.json()).error, 'free_quota_exhausted');
  providerStatus = 200;
  timeout = true;
  assert.equal((await request(input)).status, 504);
  timeout = false;
  const result = await request(input);
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), {
    profile: 'discovery_dialogue',
    itemId: 'P01',
    answer: { general: '合成回答', inference: '' },
  });
  assert.equal(calls.length, 9);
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
