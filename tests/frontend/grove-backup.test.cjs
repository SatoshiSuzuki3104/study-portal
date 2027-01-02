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
      treeId: ledger.grove.ecosystem.trees[1].id,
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

async function processedFixture(withFlavour = false, withFantasy = false) {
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
  const treeId = (speciesId) => {
    const tree = state.trees.find(
      (tree) => tree.speciesId === speciesId && ecosystem.treeGrowth(state, tree).mature,
    );
    assert.ok(tree, 'mature fixture tree for ' + speciesId);
    return tree.id;
  };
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
  if (withFlavour) {
    state = ecosystem.harvestTree(
      state,
      { id: 'harvest-flavour', scope, at, ordinal: ++ordinal, treeId: treeId('star-tree') },
      at,
    );
  }
  state = ecosystem.cookRecipe(
    state,
    {
      id: 'omurice',
      scope,
      at,
      recipeId: 'omurice',
      confirmed: true,
      flavourId: withFlavour ? 'tree-material-star-tree' : null,
    },
    at,
  );
  if (withFantasy) {
    for (const speciesId of ['star-tree', 'star-tree', 'moon-tree', 'glow-tree', 'glow-tree']) {
      state = ecosystem.harvestTree(
        state,
        { id: 'fantasy-' + ++ordinal, scope, at, ordinal, treeId: treeId(speciesId) },
        at,
      );
    }
    state = ecosystem.cookRecipe(
      state,
      { id: 'nebula', scope, at, recipeId: 'fantasy-nebula-parfait', confirmed: true },
      at,
    );
  }
  const parent = state.trees.find(
    (tree) => tree.speciesId === 'star-tree' && ecosystem.treeGrowth(state, tree).mature,
  );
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
  return { backup, core, adapter, ledger };
}

test('500-tree backup retains processed lots, cooked meals and cross-island parent trees', async () => {
  const { backup, core, adapter, ledger } = await processedFixture();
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

// Recompute a valid digest to exercise semantic checks, not checksum rejection.
function recomputeChecksum(file) {
  const canonical = (value) =>
    Array.isArray(value)
      ? value.map(canonical)
      : value && typeof value === 'object'
        ? Object.fromEntries(
            Object.keys(value)
              .sort()
              .map((key) => [key, canonical(value[key])]),
          )
        : value;
  const { checksum: oldChecksum, ...payload } = file;
  file.checksum = require('node:crypto')
    .createHash('sha256')
    .update(JSON.stringify(canonical(payload)))
    .digest('hex');
  assert.notEqual(file.checksum, oldChecksum);
}

test('processing cannot inflate validly checksummed event/lot/inventory amounts', async () => {
  const { backup, core, ledger } = await processedFixture();
  const good = await backup.createGroveBackup(ledger, scope, at, qualifications);
  const forged = structuredClone(good);
  const state = forged.data.grove.ecosystem;
  const event = state.events.find((row) => row.type === 'process');
  const lot = state.lots.find((row) => row.id === event.lotId);
  event.quantity = lot.quantity = 100;
  lot.remaining += 99;
  state.inventory[lot.materialId] += 99;
  recomputeChecksum(forged);
  await assert.rejects(backup.verifyGroveBackup(forged, scope, at, qualifications), /内容が不正/);
  await assert.rejects(backup.createGroveBackup(forged.data, scope, at, qualifications));
  const target = core.emptyLedger();
  const preserved = structuredClone(target);
  assert.throws(() =>
    backup.restoreVerifiedGroveBackup(target, forged.data, scope, at, qualifications),
  );
  assert.deepEqual(target, preserved);
});

test('processing consumes exactly three tomato units, including split lots', async () => {
  const { backup, ledger } = await processedFixture();
  const state = ledger.grove.ecosystem;
  const event = state.events.find((row) => row.type === 'process');
  assert.equal(event.consumed.length, 3);
  await backup.createGroveBackup(ledger, scope, at, qualifications);
  const omitted = event.consumed.pop();
  const lot = state.lots.find((row) => row.id === omitted.lotId);
  lot.remaining += omitted.quantity;
  state.inventory[lot.materialId] += omitted.quantity;
  state.lots.find((row) => row.id === event.lotId).parentLots = structuredClone(event.consumed);
  await assert.rejects(backup.createGroveBackup(ledger, scope, at, qualifications));
});

test('review-only sources cannot justify claimed credits, but a preserved original revision can', async () => {
  const { backup, core, ledger } = await processedFixture();
  const file = await backup.createGroveBackup(ledger, scope, at, qualifications);
  const forged = structuredClone(file);
  forged.data.sessions[0].review = true;
  recomputeChecksum(forged);
  await assert.rejects(backup.verifyGroveBackup(forged, scope, at, qualifications), /内容が不正/);
  const target = core.emptyLedger();
  const preserved = structuredClone(target);
  assert.throws(() =>
    backup.restoreVerifiedGroveBackup(target, forged.data, scope, at, qualifications),
  );
  assert.deepEqual(target, preserved);
  const { id, start, end, qualification, subject } = ledger.sessions[0];
  core.saveManualSession(ledger, {
    id,
    qualification,
    subject,
    start: start + 60_000,
    end,
    now: at + 1,
    edit: true,
  });
  assert.equal(ledger.sessions[0].revisions[0].start, start);
  const corrected = await backup.createGroveBackup(ledger, scope, at + 1, qualifications);
  const data = await backup.verifyGroveBackup(corrected, scope, at + 1, qualifications);
  assert.equal(
    backup.restoreVerifiedGroveBackup(target, data, scope, at + 1, qualifications),
    true,
  );
  assert.deepEqual(target.grove, ledger.grove);
  assert.deepEqual(target.sessions, ledger.sessions);
});

test('a skipped claimed queue entry with no credit remains restorable', async () => {
  const [backup, core, adapter, , log] = await modules;
  const ledger = core.emptyLedger();
  ledger.sessions.push({
    id: 'skipped-study',
    qualification: 'met',
    subject: '',
    mode: 'nexus',
    review: false,
    start: at - 26 * 60_000,
    end: at,
  });
  adapter.enqueueGroveStudy(ledger, 'skipped-study');
  ledger.sessions[0].review = true;
  adapter.claimGroveStudy(ledger, scope, 'fixture-seed', at);
  log.syncTrees(ledger, scope, at);
  assert.equal(ledger.grove.ms, 0);
  assert.deepEqual(ledger.grove.claimed, ['skipped-study']);
  const file = await backup.createGroveBackup(ledger, scope, at, qualifications);
  const data = await backup.verifyGroveBackup(file, scope, at, qualifications);
  const target = core.emptyLedger();
  assert.equal(backup.restoreVerifiedGroveBackup(target, data, scope, at, qualifications), true);
  assert.deepEqual(target.grove, ledger.grove);
  assert.deepEqual(target.groveStudyQueue, ledger.groveStudyQueue);
});

test('cooking validates exact required ingredients and optional flavour in all backup paths', async () => {
  for (const withFlavour of [false, true]) {
    const { backup, core, ledger } = await processedFixture(withFlavour);
    const good = await backup.createGroveBackup(ledger, scope, at, qualifications);
    const verified = await backup.verifyGroveBackup(good, scope, at, qualifications);
    const restored = core.emptyLedger();
    assert.equal(
      backup.restoreVerifiedGroveBackup(restored, verified, scope, at, qualifications),
      true,
    );
    assert.deepEqual(restored.grove, ledger.grove);
    const mutations = [
      (state) => {
        const meal = state.meals[0];
        const index = meal.consumed.findIndex((row) => row.materialId === 'ingredient-egg');
        const [omitted] = meal.consumed.splice(index, 1);
        const lot = state.lots.find((row) => row.id === omitted.lotId);
        lot.remaining += omitted.quantity;
        state.inventory[lot.materialId] += omitted.quantity;
      },
    ];
    if (withFlavour) {
      mutations.push(
        (state) => {
          state.meals[0].fantasyFlavour.effect = 'forged-effect';
        },
        (state) => {
          const meal = state.meals[0];
          const index = meal.consumed.findIndex(
            (row) => row.materialId === 'tree-material-star-tree',
          );
          const [omitted] = meal.consumed.splice(index, 1);
          const lot = state.lots.find((row) => row.id === omitted.lotId);
          lot.remaining += omitted.quantity;
          state.inventory[lot.materialId] += omitted.quantity;
        },
        (state) => {
          state.meals[0].fantasyFlavour = null;
          state.events.find((row) => row.type === 'cook').flavourId = null;
        },
      );
    }
    for (const mutate of mutations) {
      const forged = structuredClone(good);
      mutate(forged.data.grove.ecosystem);
      recomputeChecksum(forged);
      await assert.rejects(
        backup.createGroveBackup(forged.data, scope, at, qualifications),
        /内容が不正/,
      );
      await assert.rejects(
        backup.verifyGroveBackup(forged, scope, at, qualifications),
        /内容が不正/,
      );
      const target = core.emptyLedger();
      const before = structuredClone(target);
      assert.throws(
        () => backup.restoreVerifiedGroveBackup(target, forged.data, scope, at, qualifications),
        /内容が不正/,
      );
      assert.deepEqual(target, before);
    }
  }
});

test('fantasy dish backup restores and rejects forged material provenance', async () => {
  const { backup, core, ledger } = await processedFixture(false, true);
  const file = await backup.createGroveBackup(ledger, scope, at, qualifications);
  const data = await backup.verifyGroveBackup(file, scope, at, qualifications);
  const target = core.emptyLedger();
  assert.equal(backup.restoreVerifiedGroveBackup(target, data, scope, at, qualifications), true);
  assert.deepEqual(target.grove, ledger.grove);
  assert.equal(target.grove.ecosystem.meals.at(-1).recipeId, 'fantasy-nebula-parfait');
  const forged = structuredClone(file);
  const state = forged.data.grove.ecosystem;
  const [omitted] = state.meals.at(-1).consumed.splice(0, 1);
  state.lots.find((row) => row.id === omitted.lotId).remaining += omitted.quantity;
  state.inventory[omitted.materialId] += omitted.quantity;
  recomputeChecksum(forged);
  await assert.rejects(backup.verifyGroveBackup(forged, scope, at, qualifications), /内容が不正/);
});

test('three-stage tomato processing survives verified backup and restores exact parent lots', async () => {
  const { backup, core, ledger } = await processedFixture();
  const [, , , ecosystem] = await modules;
  let state = ledger.grove.ecosystem;
  const harvest = (speciesId, ordinal) => {
    const tree = state.trees.find(
      (row) => row.speciesId === speciesId && ecosystem.treeGrowth(state, row).mature,
    );
    assert.ok(tree, 'mature fixture tree for ' + speciesId);
    state = ecosystem.harvestTree(
      state,
      { id: 'chain-harvest-' + ordinal, scope, at, ordinal, treeId: tree.id },
      at,
    );
  };
  harvest('pantry-tomato', 10);
  harvest('pantry-tomato', 11);
  harvest('pantry-salt', 12);
  harvest('pantry-garlic', 13);
  for (const processingId of ['tomato-puree', 'tomato-sauce', 'pizza-sauce']) {
    state = ecosystem.processMaterial(
      state,
      { id: processingId, scope, at, processingId, confirmed: true },
      at,
    );
  }
  assert.equal(state.inventory['ingredient-pizza-sauce'], 1);
  assert.equal(state.inventory['ingredient-tomato-puree'], 0);
  assert.equal(state.inventory['ingredient-tomato-sauce'], 0);
  assert.ok(state.lots.at(-1).parentLots.some((row) => row.lotId === 'processed-lot:tomato-sauce'));
  ledger.grove.ecosystem = state;
  const file = await backup.createGroveBackup(ledger, scope, at, qualifications);
  const data = await backup.verifyGroveBackup(file, scope, at, qualifications);
  const target = core.emptyLedger();
  backup.restoreVerifiedGroveBackup(target, data, scope, at, qualifications);
  assert.deepEqual(target.grove.ecosystem, state);
});

test('growth clock and harvest start markers survive exact transfer and reject inconsistent growth records', async () => {
  const { backup, core, ecosystem, ledger } = await fixture();
  const file = await backup.createGroveBackup(ledger, scope, at, qualifications);
  const data = await backup.verifyGroveBackup(file, scope, at, qualifications);
  const target = core.emptyLedger();
  backup.restoreVerifiedGroveBackup(target, data, scope, at, qualifications);
  const state = target.grove.ecosystem;
  assert.equal(state.growthClockMs, target.grove.ms);
  assert.equal(ecosystem.treeGrowth(state, state.trees[0]).stage, 0);
  assert.equal(ecosystem.treeGrowth(state, state.trees[1]).mature, true);
  assert.equal(ecosystem.treeGrowth(state, state.trees[2]).stage, 0);
  for (const change of [
    (g) => g.growthClockMs++,
    (g) => delete g.trees[0].growthStartMs,
    (g) => g.events.find((e) => e.id === 'harvest-one').growthStartMs--,
    (g) => (g.trees[2].growthStartMs = 0),
  ]) {
    const invalid = structuredClone(ledger);
    change(invalid.grove.ecosystem);
    await assert.rejects(backup.createGroveBackup(invalid, scope, at, qualifications));
  }
});

test('meadow placements: legacy anchors, automatic awards, manual holding and backup audit', async () => {
  const [backup, core, adapter, ecosystem, log] = await modules;
  const { meadowCell, meadowPlantingMode, planMeadowLayout } =
    await import('../../frontend/study/grove-planting.mjs');
  const { forestPlots } = await import('../../frontend/study/grove-scene.mjs');
  const ledger = core.emptyLedger();
  const award = (id, minutes, end) => {
    ledger.sessions.push({
      id,
      qualification: qualifications[0],
      subject: '',
      mode: 'nexus',
      review: false,
      start: end - minutes * 60_000,
      end,
    });
    adapter.enqueueGroveStudy(ledger, id);
    adapter.claimGroveStudy(ledger, scope, 'layout-fixture', end);
    log.syncTrees(ledger, scope, end);
  };
  award('legacy-layout', 25, at);
  // Simulated backup from before v1 (no coordinate fields on the original event).
  for (const event of ledger.grove.ecosystem.events) {
    delete event.layout;
    delete event.layoutVersion;
  }
  const legacy = await backup.createGroveBackup(ledger, scope, at, qualifications);
  const firstId = ledger.grove.ecosystem.trees[0].id;
  assert.equal(ecosystem.groundMeadowLayout(ledger.grove.ecosystem, 0), null);
  award('auto-layout', 25, at + 25 * 60_000);
  const auto = ecosystem.groundMeadowLayout(ledger.grove.ecosystem, 0);
  assert.equal(auto.length, 2);
  assert.ok(auto.every((row) => row.position));
  const legacyCell = meadowCell(auto[0].position, 0);
  const oldCell = forestPlots('meadow')[0];
  assert.ok(Math.abs(legacyCell.x - oldCell.x) < 0.07);
  assert.ok(Math.abs(legacyCell.y - oldCell.y) < 0.05);
  assert.equal(legacyCell.size, oldCell.size);
  const changeAt = at + 26 * 60_000;
  ledger.grove.ecosystem = ecosystem.setMeadowPlantingMode(
    ledger.grove.ecosystem,
    { id: 'manual-mode', scope, at: changeAt, mode: 'manual' },
    changeAt,
  );
  assert.equal(meadowPlantingMode(ledger.grove.ecosystem.events), 'manual');
  award('manual-layout', 25, at + 51 * 60_000);
  const held = ecosystem.groundMeadowLayout(ledger.grove.ecosystem, 0);
  assert.deepEqual(held.slice(0, 2), auto);
  assert.equal(held[2].position, null);
  assert.equal(ledger.grove.ecosystem.earnedTrees, 3);
  assert.deepEqual(adapter.availableHarvestOrdinals(ledger.grove.ecosystem), [1, 2, 3]);
  const ids = ledger.grove.ecosystem.trees.map((tree) => tree.id);
  let target;
  for (let x = 2000; x <= 8000 && !target; x += 1000) {
    try {
      planMeadowLayout({
        activeIds: ids,
        baselineIds: ids,
        previous: held,
        treeId: held[2].treeId,
        mode: 'manual',
        target: { x, y: 6000 },
        seed: ledger.grove.ecosystem.seed,
      });
      target = { x, y: 6000 };
    } catch {
      // The fixture deliberately contains a prior auto-positioned tree.
    }
  }
  assert.ok(target);
  const event = {
    id: 'manual-coordinate',
    scope,
    island: 0,
    treeId: held[2].treeId,
    mode: 'manual',
    target,
    at: at + 52 * 60_000,
  };
  const before = structuredClone(ledger.grove.ecosystem);
  assert.throws(() =>
    ecosystem.placeMeadowTree(before, { ...event, target: { x: 0, y: 0 } }, event.at),
  );
  ledger.grove.ecosystem = ecosystem.placeMeadowTree(before, event, event.at);
  const placed = ecosystem.groundMeadowLayout(ledger.grove.ecosystem, 0);
  assert.deepEqual(placed.slice(0, 2), auto);
  assert.deepEqual({ x: placed[2].position.x, y: placed[2].position.y }, event.target);
  assert.deepEqual(ledger.grove.ecosystem.trees, before.trees);
  assert.deepEqual(ledger.grove.ecosystem.inventory, before.inventory);
  assert.equal(
    ecosystem.placeMeadowTree(ledger.grove.ecosystem, event, event.at),
    ledger.grove.ecosystem,
  );
  const file = await backup.createGroveBackup(ledger, scope, event.at, qualifications);
  const data = await backup.verifyGroveBackup(file, scope, event.at, qualifications);
  assert.deepEqual(ecosystem.groundMeadowLayout(data.grove.ecosystem, 0), placed);
  assert.equal(data.grove.ecosystem.trees[0].id, firstId);
  const altered = structuredClone(ledger);
  altered.grove.ecosystem.events.at(-1).layout[0].position.x += 1;
  await assert.rejects(backup.createGroveBackup(altered, scope, event.at, qualifications));
  const invented = structuredClone(ledger);
  invented.grove.ecosystem.events.at(-1).layout[2].treeId = 'not-earned';
  await assert.rejects(backup.createGroveBackup(invented, scope, event.at, qualifications));
  assert.ok(await backup.verifyGroveBackup(legacy, scope, event.at, qualifications));
});
