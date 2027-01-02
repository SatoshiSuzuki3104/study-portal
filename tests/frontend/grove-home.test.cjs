const test = require('node:test');
const assert = require('node:assert/strict');
const now = Date.parse('2026-12-30T12:00:00+09:00');
const scope = 'home-fixture';
async function setup(minutes = 76) {
  const { emptyLedger } = await import('../../frontend/study/roadmap-core.mjs');
  const adapter = await import('../../frontend/study/grove-mvp.mjs');
  const { harvestFromHome } = await import('../../frontend/study/grove-explore.mjs');
  const ledger = emptyLedger();
  ledger.sessions.push({
    id: 'home-study',
    qualification: 'met',
    subject: '',
    mode: 'nexus',
    review: false,
    start: now - minutes * 60000,
    end: now,
  });
  adapter.enqueueGroveStudy(ledger, 'home-study');
  adapter.claimGroveStudy(ledger, scope, 'home-fixture', now);
  (await import('../../frontend/study/grove-log.mjs')).syncTrees(ledger, scope, now);
  return { ledger, adapter, harvestFromHome };
}
test('HOME opt-in spends only confirmed remaining credits once and survives a complete backup', async () => {
  const { ledger, adapter, harvestFromHome } = await setup();
  const { harvestRoom } = await import('../../frontend/study/grove-explore.mjs');
  const { createGroveBackup, verifyGroveBackup } =
    await import('../../frontend/study/grove-backup.mjs');
  assert.equal(harvestFromHome(ledger, scope, now), 0);
  ledger.homeHarvestTarget = 0;
  assert.equal(harvestFromHome(ledger, 'other', now), 0);
  assert.equal(harvestFromHome(ledger, scope, now - 1), 0);
  ledger.active = { id: 'running' };
  assert.equal(harvestFromHome(ledger, scope, now), 0);
  delete ledger.active;
  assert.equal(harvestFromHome(ledger, scope, now), 2);
  const state = ledger.grove.ecosystem;
  assert.equal(adapter.availableHarvestOrdinals(state).length, 1);
  assert.equal(harvestFromHome(ledger, scope, now), 0);
  assert.equal(
    harvestRoom(state, { id: 'manual', scope, at: now, island: 0, confirmed: true }, now),
    state,
  );
  const file = await createGroveBackup(ledger, scope, now, ['met']);
  const data = await verifyGroveBackup(file, scope, now, ['met']);
  assert.deepEqual(data.grove, ledger.grove);
  assert.equal(data.homeHarvestTarget, undefined);
});
test('HOME catches up in bounded batches, respects target and ignores a running or subthreshold session', async () => {
  const { ledger, harvestFromHome } = await setup(26 * 25);
  ledger.homeHarvestTarget = 2;
  assert.equal(harvestFromHome(ledger, scope, now), 0);
  ledger.homeHarvestTarget = 1;
  assert.equal(harvestFromHome(ledger, scope, now), 0); // latest plant is not mature
  ledger.homeHarvestTarget = 'all';
  assert.equal(harvestFromHome(ledger, scope, now), 25);
  assert.ok(
    ledger.grove.ecosystem.events.filter((e) => e.type === 'harvest').every((e) => e.island === 0),
  );
  assert.equal(
    new Set(ledger.grove.ecosystem.events.filter((e) => e.type === 'harvest').map((e) => e.treeId))
      .size,
    25,
  );
  assert.equal(harvestFromHome(ledger, scope, now), 0);
  const short = (await setup(24)).ledger;
  short.homeHarvestTarget = 'all';
  assert.equal(harvestFromHome(short, scope, now), 0);
});
