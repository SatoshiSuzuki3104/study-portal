'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { localModel, validateRequest, makePayload, validateResult } = require('./core.cjs');
const fixtures = require('./benchmark-fixtures.json');

function summarize(rows) {
  const valid = rows.filter((r) => !r.error && !r.uncertain);
  const expected = valid.flatMap((r) => r.expected);
  const actual = valid.flatMap((r) => r.actual);
  return {
    cases: rows.length,
    scored: valid.length,
    uncertainOrFailed: rows.length - valid.length,
    exactItemAgreement: expected.length
      ? actual.filter((x, i) => x === expected[i]).length / expected.length
      : null,
    meanAbsoluteItemError: expected.length
      ? actual.reduce((n, x, i) => n + Math.abs(x - expected[i]), 0) / expected.length
      : null,
    falseFullCredit: actual.filter((x, i) => x === 2 && expected[i] < 2).length,
  };
}

async function run(model, fetchImpl = fetch) {
  localModel(model);
  const rows = [];
  for (const f of fixtures) {
    const start = Date.now();
    try {
      const input = validateRequest(
        { model, question: f.question, criteria: f.criteria, answer: f.answer },
        model,
      );
      const res = await fetchImpl('http://127.0.0.1:11434/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(makePayload(input)),
        signal: AbortSignal.timeout(120000),
        redirect: 'error',
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const body = await res.json();
      const result = validateResult(JSON.parse(body.message?.content || ''), input);
      rows.push({
        id: f.id,
        expected: f.expected,
        actual: result.items.map((x) => x.score),
        uncertain: result.uncertain,
        ms: Date.now() - start,
      });
    } catch (error) {
      rows.push({ id: f.id, error: 'assessment_failed', ms: Date.now() - start });
    }
  }
  return {
    model,
    fixtureVersion: 1,
    created: new Date().toISOString(),
    summary: summarize(rows),
    rows,
  };
}

if (require.main === module) {
  if (process.env.NEXUS_OLLAMA_LOCAL_CONFIRMED !== '1') {
    console.error('Verify cloud disabled and set NEXUS_OLLAMA_LOCAL_CONFIRMED=1.');
    process.exit(1);
  }
  const model = process.argv[2];
  run(model)
    .then((report) => {
      const target = path.resolve('nexus-ai-benchmark-' + Date.now() + '.json');
      fs.writeFileSync(target, JSON.stringify(report, null, 2), { flag: 'wx' });
      console.log(JSON.stringify(report.summary, null, 2));
      console.log('Saved: ' + target);
    })
    .catch(() => {
      console.error('Benchmark failed: check model and Ollama.');
      process.exitCode = 1;
    });
}
module.exports = { summarize, run };
