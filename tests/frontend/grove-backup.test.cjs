const test = require('node:test');
const assert = require('node:assert/strict');
const at = Date.parse('2026-12-30T12:00:00+09:00');
const scope = 'fixture-account';
const qualifications = ['met'];
const modules = Promise.all([
  import('../../frontend/study/grove-backup.mjs'),
  import('../../frontend/study/roadmap-core.mjs'),
  import('../../frontend/study/grove-mvp.mjs'),
  import('../../frontend/study/grove-ecosystem.mjs'),
  import('../../frontend/study/grove-log.mjs'),
]);
async function fixture() {
  const [backup, core, adapter, ecosystem, log] = await modules;
  const ledger = core.emptyLedger();
  ledger.sessions.push({
    id: 'confirmed-study',
    qualification: 'met',
    subject: '',
    mode: 'nexus',
    review: false,
    start: at - 76 * 60_000,
    end: at,
  });
  adapter.enqueueGroveStudy(ledger, 'confirmed-study');
  adapter.claimGroveStudy(ledger, scope, 'fixture-seed', at);
  log.logExercise(
    ledger,
    scope,
    { id: 'workout-one', at, kind: '筋トレ', amount: 1, unit: '件' },
    at,
    0,
  );
  const game = ledger.grove;
  game.ecosystem = ecosystem.harvestTree(
    game.ecosystem,
    { id: 'harvest-one', scope, ordinal: 1, treeId: game.ecosystem.trees[0].id, at },
    at,
  );
  log.syncTrees(ledger, scope, at);
  return { backup, core, adapter, ecosystem, log, ledger };
}

test('complete forest backup preserves seed, exact inventory, events, animals, spent rights and remainder', async () => {
  const { backup, core, adapter, ledger } = await fixture();
  const file = await backup.createGroveBackup(ledger, scope, at, qualifications);
  const payload = await backup.verifyGroveBackup(
    JSON.parse(JSON.stringify(file)),
    scope,
    at,
    qualifications,
  );
  const target = core.emptyLedger();
  target.budget.weekday = 7;
  assert.equal(backup.restoreVerifiedGroveBackup(target, payload, scope, at, qualifications), true);
  assert.deepEqual(target.grove, ledger.grove);
  assert.deepEqual(target.groveLog, ledger.groveLog);
  assert.deepEqual(target.groveStudyQueue, ledger.groveStudyQueue);
  assert.deepEqual(target.sessions, ledger.sessions);
  assert.equal(target.grove.ms % (25 * 60_000), 60_000);
  assert.deepEqual(adapter.availableHarvestOrdinals(target.grove.ecosystem), [2, 3]);
  assert.equal(target.budget.weekday, 7);
  assert.equal(
    backup.restoreVerifiedGroveBackup(target, payload, scope, at, qualifications),
    false,
  );
  assert.deepEqual(target.grove, ledger.grove);
});
test('older divergent backup cannot resurrect spent rights or replace a forest', async () => {
  const { backup, ecosystem, ledger } = await fixture();
  const file = await backup.createGroveBackup(ledger, scope, at, qualifications);
  const payload = await backup.verifyGroveBackup(file, scope, at, qualifications);
  ledger.grove.ecosystem = ecosystem.harvestTree(
    ledger.grove.ecosystem,
    {
      id: 'harvest-two',
      scope,
      ordinal: 2,
      treeId: ledger.grove.ecosystem.trees[0].id,
      at: at + 1,
    },
    at + 1,
  );
  const preserved = structuredClone(ledger);
  assert.throws(
    () => backup.restoreVerifiedGroveBackup(ledger, payload, scope, at + 1, qualifications),
    /既存の森/,
  );
  assert.deepEqual(ledger, preserved);
});
test('scope, checksum, malformed histories and active timers fail closed', async () => {
  const { backup, ledger } = await fixture();
  const file = await backup.createGroveBackup(ledger, scope, at, qualifications);
  await assert.rejects(backup.verifyGroveBackup(file, 'another-account', at, qualifications));
  const corrupted = structuredClone(file);
  corrupted.data.grove.ecosystem.inventory['unearned'] = 100;
  await assert.rejects(backup.verifyGroveBackup(corrupted, scope, at, qualifications), /照合値/);
  const bad = structuredClone(ledger);
  bad.grove.ecosystem.lots[0].remaining = -1;
  await assert.rejects(backup.createGroveBackup(bad, scope, at, qualifications));
  const noSource = structuredClone(ledger);
  noSource.grove.claimed = [];
  await assert.rejects(backup.createGroveBackup(noSource, scope, at, qualifications));
  ledger.active = { id: 'active-timer' };
  await assert.rejects(backup.createGroveBackup(ledger, scope, at, qualifications), /計測/);
});

test('500-tree backup retains processed lots, cooked meals and cross-island parent trees', async () => {
  const [backup, core, adapter, ecosystem, log] = await modules;
  const ledger = core.emptyLedger();
  const duration = 625 * 60000;
  for (let i = 0; i < 20; i++) {
    const end = at - (19 - i) * duration;
    const id = 'batch-' + i;
    ledger.sessions.push({
      id,
      qualification: 'met',
      subject: '',
      mode: 'nexus',
      review: false,
      start: end - duration,
      end,
    });
    adapter.enqueueGroveStudy(ledger, id);
  }
  adapter.claimGroveStudy(ledger, scope, 'fixture-seed', at);
  let state = ledger.grove.ecosystem;
  const treeId = (speciesId) => state.trees.find((tree) => tree.speciesId === speciesId).id;
  let ordinal = 0;
  for (const speciesId of [
    'tomato',
    'tomato',
    'tomato',
    'rice',
    'water',
    'egg',
    'egg',
    'oil',
    'salt',
  ]) {
    ordinal++;
    state = ecosystem.harvestTree(
      state,
      { id: 'harvest-' + ordinal, scope, at, ordinal, treeId: treeId('pantry-' + speciesId) },
      at,
    );
  }
  state = ecosystem.processMaterial(
    state,
    { id: 'ketchup', scope, at, processingId: 'tomato-ketchup', confirmed: true },
    at,
  );
  state = ecosystem.cookRecipe(
    state,
    { id: 'omurice', scope, at, recipeId: 'omurice', confirmed: true },
    at,
  );
  const parent = state.trees.find((tree) => tree.speciesId === 'star-tree');
  state = ecosystem.fuseCelestialTrees(
    state,
    {
      id: 'first-star',
      scope,
      at,
      confirmed: true,
      island: parent.island,
      leftId: parent.id,
      rightId: treeId('meteor-tree'),
    },
    at,
  );
  ledger.grove.ecosystem = state;
  log.syncTrees(ledger, scope, at);
  const file = await backup.createGroveBackup(ledger, scope, at, qualifications);
  const data = await backup.verifyGroveBackup(file, scope, at, qualifications);
  const target = core.emptyLedger();
  backup.restoreVerifiedGroveBackup(target, data, scope, at, qualifications);
  assert.deepEqual(target.grove, ledger.grove);
  assert.equal(target.grove.ecosystem.meals.length, 1);
  assert.equal(target.grove.ecosystem.trees.filter((tree) => tree.status === 'fused').length, 2);
  assert.equal(adapter.availableHarvestOrdinals(target.grove.ecosystem).length, 491);
  const invalid = structuredClone(ledger);
  invalid.grove.ecosystem.meals[0].consumed[0].lotId = 'missing';
  await assert.rejects(backup.createGroveBackup(invalid, scope, at, qualifications));
  const broken = core.emptyLedger();
  broken.grove = { schema: 99 };
  assert.throws(() => backup.restoreVerifiedGroveBackup(broken, data, scope, at, qualifications));
  assert.deepEqual(broken.grove, { schema: 99 });
});

test('eggs and milk preserve animal provenance and resting state across backup restore', async () => {
  const { backup, ledger, ecosystem, log } = await fixture();
  for (const species of ['chicken', 'cow']) {
    let match;
    for (let i = 0; i < 500; i++) {
      const id = species + '-' + i;
      const next = ecosystem.rewardExerciseAnimal(
        ledger.grove.ecosystem,
        { id, scope, sourceId: id, confirmed: true, at: at + 1, island: 0 },
        at + 1,
      );
      if (next.animals.at(-1).speciesId === species) {
        match = next;
        break;
      }
    }
    assert.ok(match);
    const animalId = match.animals.at(-1).id;
    for (let i = 0; match.animals.at(-1).hp > 0; i++) {
      match = ecosystem.collectAnimalMaterial(
        match,
        { animalId, id: 'produce-' + species + i, at: at + 2, scope, collectProduce: true },
        at + 2,
      );
    }
    ledger.grove.ecosystem = match;
  }
  log.syncTrees(ledger, scope, at + 2);
  const file = await backup.createGroveBackup(ledger, scope, at + 2, qualifications);
  await backup.verifyGroveBackup(file, scope, at + 2, qualifications);
});
