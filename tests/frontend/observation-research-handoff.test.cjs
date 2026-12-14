const { test } = require('node:test');
const assert = require('node:assert/strict');
const modulePath = '../../frontend/expansion/research/observation-handoff.mjs';

test('observation research handoff: validation and explicit draft transfer', async () => {
  const { buildObservationResearchDraft, createObservationResearchHandoff } = await import(
    modulePath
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
    if (mode === 'guest') session.scope = 'guest';
    if (mode === 'badEpoch') session.epoch = '1';
    let dispatched = 0;
    const question = {
      value: ['replace', 'cancel', 'confirmStale'].includes(mode) ? 'old' : '',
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
        if (mode === 'mutate') session.epoch = 2;
        return true;
      },
      document,
      confirmReplace: () => {
        if (mode === 'confirmStale') session.scope = 'other';
        return mode === 'replace' || mode === 'confirmStale';
      },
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
  assert.equal(build({ style: undefined }), null);
  assert.equal(build({ style: 'unknown' }), null);
  for (const style of ['line', 'bar', 'point', 'stack', 'snapshot']) {
    assert.ok(build({ style }));
  }
  const snapshot = JSON.stringify(['', '2026-12-01T00:00:00Z', '2026-12-01T00:00:01Z']);
  const forecastRow = (value) => withRow({ kind: 'FCST', snapshot: value });
  assert.equal(JSON.parse(forecastRow(snapshot).context).series[0].snapshot, snapshot);
  for (const value of [
    'not-a-timestamp',
    '1',
    '2026-02-29T00:00:00Z',
    '["","",""]',
    '["","2026-12-01T00:00:00Z"]',
    '["invalid","2026-12-01T00:00:00Z",""]',
    '[null,"2026-12-01T00:00:00Z",""]',
  ]) {
    assert.equal(forecastRow(value), null);
  }
  assert.equal(build({ series: Array(5).fill(row) }), null);
  assert.equal(withRow({ source: 'a\nb' }), null);
  assert.equal(withRow({ source: '' }), null);
  const ready = runHandoffCase('valid');
  assert.equal(ready.result, 'ready');
  assert.equal(ready.dispatched, 1);
  assert.ok(ready.context.includes('jma_obs'));
  const stale = runHandoffCase('stale');
  assert.equal(stale.result, 'unavailable');
  assert.ok(!stale.question && !stale.context && !stale.dispatched);
  const cancelled = runHandoffCase('cancel');
  assert.equal(cancelled.result, 'cancelled');
  assert.equal(cancelled.question, 'old');
  assert.equal(cancelled.context, '');
  assert.equal(runHandoffCase('replace').result, 'ready');
  assert.equal(runHandoffCase('missing').result, 'unavailable');
  const mutated = runHandoffCase('mutate');
  assert.equal(mutated.result, 'unavailable');
  assert.ok(!mutated.question && !mutated.context && !mutated.dispatched);
  const confirmStale = runHandoffCase('confirmStale');
  assert.equal(confirmStale.result, 'unavailable');
  assert.equal(confirmStale.question, 'old');
  assert.ok(!confirmStale.context && !confirmStale.dispatched);
  assert.equal(runHandoffCase('guest').result, 'unavailable');
  assert.equal(runHandoffCase('badEpoch').result, 'unavailable');
});

test('research action is explicit, unique and disposable', async () => {
  const { mountObservationResearchAction } = await import(modulePath);
  let clicks = 0;
  let listener;
  let removed = 0;
  const doc = {
    createElement() {
      return {
        setAttribute() {},
        addEventListener(type, callback) {
          listener = callback;
        },
        removeEventListener() {
          listener = null;
        },
        remove() {
          removed++;
        },
      };
    },
  };
  const root = {
    ownerDocument: doc,
    isConnected: true,
    append() {},
  };
  const options = {
    readSelection: () => 'selection',
    handoff: (selection) => {
      assert.equal(selection, 'selection');
      clicks++;
      return 'ready';
    },
  };
  const dispose = mountObservationResearchAction(root, options);
  assert.equal(clicks, 0);
  assert.throws(() => mountObservationResearchAction(root, options), /duplicate/);
  listener();
  assert.equal(clicks, 1);
  root.isConnected = false;
  listener();
  assert.equal(clicks, 1);
  const staleClick = listener;
  dispose();
  dispose();
  assert.equal(removed, 2);
  assert.equal(listener, null);
  staleClick();
  assert.equal(clicks, 1);
  root.isConnected = true;
  mountObservationResearchAction(root, options)();
  assert.equal(removed, 4);
});

test('dashboard identity preserves distinct aggregation windows and rejects ambiguous metadata', async () => {
  const { buildObservationResearchDraft } = await import(modulePath);
  const catalog = new Map([['WX.01', { name: '最高気温', supported: true }]]);
  const row = { id: 'WX.01', source: 'jma_obs', unit: '℃', location: 'osaka', kind: 'OBS' };
  const identity = (aggregation, window = [0, 86400000]) => {
    const parts = Array(32).fill(null);
    parts.splice(0, 7, row.id, row.source, row.location, row.kind, row.unit, 'dataset', 'adapter');
    parts[19] = aggregation;
    parts[30] = window;
    return JSON.stringify(parts);
  };
  const a = { ...row, key: identity('daily_max') };
  const b = { ...row, key: identity('daily_mean') };
  const build = (series) =>
    buildObservationResearchDraft(
      { start: '2026-12-01', end: '2026-12-09', period: 'day', style: 'line', series },
      catalog,
    );
  const context = JSON.parse(build([a, b]).context);
  assert.equal(context.identityStatus, 'dashboard_identity');
  assert.equal(context.series[0].identity[19], 'daily_max');
  assert.equal(context.series[1].identity[19], 'daily_mean');
  assert.equal(build([a, a]), null);
  assert.equal(build([a, row]), null);
  assert.equal(build([{ ...a, location: 'other' }]), null);
  assert.equal(build([{ ...a, key: 'invalid' }]), null);
  assert.equal(build([{ ...a, key: identity('daily_max', [0, 0]) }]), null);
  assert.equal(build([{ ...a, key: identity({ token: 'secret' }) }]), null);
  assert.equal(JSON.parse(build([row]).context).identityStatus, 'display_metadata_only');
});
