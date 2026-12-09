const { test } = require('node:test');
const assert = require('node:assert/strict');

test('observation research handoff: validation and explicit draft transfer', async () => {
  const { buildObservationResearchDraft, createObservationResearchHandoff } = await import(
    '../../frontend/expansion/research/observation-handoff.mjs'
  );
  const catalog = new Map([
    ['WX.01', { name: '最高気温', supported: true }],
    ['WX.02', { name: '最低気温', supported: true }],
  ]);
  const row = { id: 'WX.01', source: 'jma_obs', unit: '℃', location: 'osaka', kind: 'OBS' };
  const sample = {
    start: '2026-12-01',
    end: '2026-12-09',
    period: 'day',
    style: 'line',
    series: [row],
  };
  function runHandoffCase(mode) {
    let session = { authorized: true, scope: 'test', epoch: 1 };
    let dispatched = 0;
    const question = {
      value: mode === 'replace' || mode === 'cancel' ? 'old' : '',
      dispatchEvent() {
        dispatched++;
      },
      focus() {},
    };
    const context = { value: '' };
    const document = {
      defaultView: { Event: class {} },
      getElementById(id) {
        return id === 'paperResearchQuestion' ? question : mode === 'missing' ? null : context;
      },
    };
    const handoff = createObservationResearchHandoff({
      catalog,
      getSession: () => session,
      openResearch: () => {
        if (mode === 'stale') session = { ...session, epoch: 2 };
        return true;
      },
      document,
      confirmReplace: () => mode === 'replace',
    });
    const result = handoff(sample);
    return { result, question: question.value, context: context.value, dispatched };
  }
  const build = (patch = {}) => buildObservationResearchDraft({ ...sample, ...patch }, catalog);
  const withRow = (patch) => build({ series: [{ ...row, ...patch }] });
  assert.ok(build(), 'valid');
  assert.ok(!withRow({ values: [12345], access: 'secret' }).context.includes('12345'));
  assert.equal(build({ start: '2026-02-29' }), null);
  assert.equal(build({ start: '2026-12-10' }), null);
  assert.equal(build({ series: [row, row] }), null);
  assert.equal(withRow({ id: 'bad' }), null);
  assert.equal(withRow({ kind: 'FCST' }), null);
  const forecast = withRow({ kind: 'FCST', snapshot: '2026-12-01T00:00:00Z' });
  assert.equal(JSON.parse(forecast.context).series[0].kind, 'FCST');
  assert.equal(build({ style: 'index' }), null);
  assert.equal(build({ series: Array(5).fill(row) }), null);
  assert.equal(withRow({ source: 'a\nb' }), null);
  assert.equal(withRow({ source: '' }), null);
  const ready = runHandoffCase('valid');
  assert.ok(ready.result === 'ready' && ready.dispatched === 1 && ready.context.includes('jma_obs'));
  const stale = runHandoffCase('stale');
  assert.ok(stale.result === 'unavailable' && !stale.question && !stale.context && !stale.dispatched);
  const cancelled = runHandoffCase('cancel');
  assert.ok(cancelled.result === 'cancelled' && cancelled.question === 'old' && !cancelled.context);
  assert.equal(runHandoffCase('replace').result, 'ready');
  assert.equal(runHandoffCase('missing').result, 'unavailable');
});
