const test = require('node:test');
const assert = require('node:assert/strict');

test('EX10 uses only authorized same-day integrated summaries and preserves default', async () => {
  const { projectHome, startupDestination } =
    await import('../../frontend/expansion/system/nexus-today.mjs');
  const context = {
    authorized: true,
    scope: 'owner',
    date: '2026-12-09',
    now: Date.parse('2026-12-09T12:00:00Z'),
    summaries: [
      {
        featureId: 'EX08',
        scope: 'owner',
        date: '2026-12-09',
        integrated: true,
        state: 'ready',
        count: 3,
        asOf: '2026-12-09T00:00:00Z',
        privateText: 'must not copy',
      },
    ],
  };
  const cards = projectHome(context);
  assert.equal(cards.length, 5);
  assert.equal(cards[1].count, 3);
  assert.equal(cards[0].state, 'unavailable');
  assert.equal(cards[1].privateText, undefined);
  assert.equal(projectHome({ ...context, scope: 'other' })[1].state, 'unavailable');
  assert.equal(projectHome({ ...context, date: '2026-12-08' })[1].state, 'unavailable');
  assert.equal(projectHome({ ...context, authorized: false })[1].state, 'unavailable');
  assert.equal(startupDestination(undefined), 'academy');
  assert.equal(startupDestination('unknown'), 'academy');
  assert.equal(startupDestination('home'), 'home');
  const duplicate = { ...context, summaries: [...context.summaries, ...context.summaries] };
  assert.equal(projectHome(duplicate)[1].state, 'unavailable');
});

test('EX09 quota display refuses physical capacity and requires comparable samples', async () => {
  const { capacityDisplay } = await import('../../frontend/expansion/system/capacity-display.mjs');
  const sample = (value, measuredAt) => ({
    scope: 'owner',
    status: 'measured',
    unit: 'bytes',
    basis: 'verified-billing-quota',
    environment: 'fixture',
    origin: 'fixture',
    value,
    measuredAt,
  });
  const context = {
    authorized: true,
    scope: 'owner',
    now: Date.parse('2026-12-09T00:00:00Z'),
    maxAgeMs: 86400000,
    capacity: {
      sameBillingPeriod: true,
      samples: [
        sample(100, '2026-12-07T00:00:00Z'),
        sample(150, '2026-12-08T00:00:00Z'),
        sample(200, '2026-12-09T00:00:00Z'),
      ],
      limit: sample(500, '2026-12-09T00:00:00Z'),
    },
  };
  const result = capacityDisplay(context);
  assert.equal(result.status, 'estimated');
  assert.equal(result.bytesPerDay, 50);
  assert.match(result.text, /約6日/);
  assert.equal(capacityDisplay({ ...context, authorized: false }).status, 'unavailable');
  const reset = { ...context, capacity: { ...context.capacity, sameBillingPeriod: false } };
  assert.equal(capacityDisplay(reset).status, 'unavailable');
  const physical = {
    ...context,
    capacity: {
      ...context.capacity,
      limit: { ...context.capacity.limit, basis: 'physical-observation-tables' },
    },
  };
  assert.equal(capacityDisplay(physical).status, 'unavailable');
});
