'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { verifyForecast } = require('./forecast-verification.cjs');

function fixture() {
  const scope = {
    indicatorId: 'WX.03',
    locationId: 'fixture-osaka',
    unit: 'degC',
    aggregation: 'daily-mean',
    targetStart: '2026-12-14T00:00:00Z',
    targetEnd: '2026-12-15T00:00:00Z',
  };
  return [
    {
      ...scope,
      kind: 'FCST',
      issuedAt: '2026-12-13T12:00:00Z',
      sourceId: 'fixture-model',
      recordId: 'forecast-1',
      value: 10,
    },
    {
      ...scope,
      kind: 'OBS',
      availableAt: '2026-12-15T01:00:00Z',
      sourceId: 'fixture-station',
      recordId: 'obs-1',
      value: 8,
    },
  ];
}

test('compare matching observed and archived forecast values without claiming causality', () => {
  assert.deepEqual(verifyForecast(...fixture()), {
    status: 'compared',
    signedError: -2,
    absoluteError: 2,
    unit: 'degC',
    forecastRecordId: 'forecast-1',
    observationRecordId: 'obs-1',
  });
});

test('reject another location, indicator, unit, aggregation or target interval', () => {
  for (const key of [
    'locationId',
    'indicatorId',
    'unit',
    'aggregation',
    'targetStart',
    'targetEnd',
  ]) {
    const [f, o] = fixture();
    o[key] = 'different';
    assert.equal(verifyForecast(f, o).reason, 'incompatible_scope');
  }
});

test('do not treat another forecast or analysis as an observation', () => {
  for (const kind of ['FCST', 'ANALYSIS', 'CALC']) {
    const [f, o] = fixture();
    assert.equal(verifyForecast(f, { ...o, kind }).reason, 'not_observation');
  }
});

test('reject retrospective forecasts and observations not yet complete', () => {
  const [f, o] = fixture();
  assert.equal(verifyForecast({ ...f, issuedAt: f.targetStart }, o).reason, 'invalid_chronology');
  assert.equal(
    verifyForecast(f, { ...o, availableAt: o.targetStart }).reason,
    'invalid_chronology',
  );
  assert.equal(
    verifyForecast({ ...f, issuedAt: '2026-11-31T12:00:00Z' }, o).reason,
    'invalid_chronology',
  );
});

test('missing evidence stays unverified, but zero is a valid measured value', () => {
  const [f, o] = fixture();
  assert.equal(verifyForecast(f, undefined).status, 'unverified');
  assert.equal(verifyForecast(f, { ...o, value: null }).reason, 'missing_value');
  assert.equal(verifyForecast(f, { ...o, recordId: '' }).reason, 'missing_provenance');
  assert.equal(verifyForecast({ ...f, value: 0 }, { ...o, value: 0 }).absoluteError, 0);
});
