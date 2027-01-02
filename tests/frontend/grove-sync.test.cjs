const test = require('node:test');
const assert = require('node:assert/strict');
const scope = 'account-sync-fixture';
const qualificationIds = ['met'];
const now = Date.parse('2026-12-30T12:00:00+09:00');
const modules = Promise.all([
  import('../../frontend/study/grove-sync.mjs'),
  import('../../frontend/study/grove-backup.mjs'),
  import('../../frontend/study/roadmap-core.mjs'),
  import('../../frontend/study/grove-mvp.mjs'),
  import('../../frontend/study/grove-ecosystem.mjs'),
  import('../../frontend/study/grove-log.mjs'),
]);
async function fixture() {
  const [sync, backup, core, adapter, ecosystem, log] = await modules;
  const initial = core.emptyLedger();
  initial.sessions.push({
    id: 'study',
    qualification: 'met',
    subject: '',
    mode: 'nexus',
    review: false,
    start: now - 75 * 60_000,
    end: now,
  });
  adapter.enqueueGroveStudy(initial, 'study');
  adapter.claimGroveStudy(initial, scope, 'sync-seed', now);
  log.syncTrees(initial, scope, now);
  const save = (ledger, at = now + 100) =>
    backup.createGroveBackup(ledger, scope, at, qualificationIds);
  const plan = (local, remote, base = null, target = scope) =>
    sync.planGroveSync({ scope: target, local, remote, base, now: now + 200, qualificationIds });
  const changed = (id, ordinal) => {
    const copy = structuredClone(initial);
    copy.grove.ecosystem = ecosystem.harvestTree(
      copy.grove.ecosystem,
      { scope, id, ordinal, treeId: copy.grove.ecosystem.trees[0].id, at: now + 1 },
      now + 1,
    );
    return copy;
  };
  const local = await save(initial);
  const equal = await plan(local, { revision: 1, backup: local });
  return {
    sync,
    plan,
    save,
    initial,
    local,
    base: equal.confirmedBase,
    empty: await save(core.emptyLedger()),
    changed,
  };
}

test('initial sync migrates an empty device without merging two settled histories', async () => {
  const { plan, local, empty, changed, save } = await fixture();
  assert.equal((await plan(local, null)).action, 'push');
  assert.equal((await plan(empty, null)).action, 'idle');
  assert.equal((await plan(empty, { revision: 1, backup: local })).action, 'pull');
  assert.equal((await plan(local, { revision: 1, backup: empty })).action, 'push');
  const fork = await save(changed('harvest-other', 1));
  assert.equal((await plan(local, { revision: 1, backup: fork })).reason, 'first-sync-diverged');
  assert.equal((await plan(local, undefined)).action, 'unavailable');
  assert.equal((await plan(local, null, null, 'guest')).action, 'unavailable');
});

test('independent harvests never double-spend a right; only one-sided changes auto-transfer', async () => {
  const { plan, local, base, changed, save, empty } = await fixture();
  assert.equal((await plan(empty, { revision: 1, backup: local }, base)).action, 'conflict');
  assert.equal((await plan(local, { revision: 2, backup: empty }, base)).action, 'conflict');
  const phone = await save(changed('phone-harvest', 1));
  const pc = await save(changed('pc-harvest', 1));
  assert.equal((await plan(phone, { revision: 1, backup: local }, base)).action, 'push');
  assert.equal((await plan(local, { revision: 2, backup: pc }, base)).action, 'pull');
  const conflict = await plan(phone, { revision: 2, backup: pc }, base);
  assert.equal(conflict.action, 'conflict');
  assert.equal(conflict.reason, 'concurrent-changes');
  assert.notEqual(conflict.localDigest, conflict.remoteDigest);
  assert.equal(phone.data.grove.ecosystem.events.at(-1).id, 'phone-harvest');
  assert.equal(pc.data.grove.ecosystem.events.at(-1).id, 'pc-harvest');
});

test('identical content, stale revisions, missing remote and failed confirmation are distinguished', async () => {
  const { sync, plan, save, initial, local, base, changed } = await fixture();
  const later = await save(initial, now + 150);
  assert.notEqual(later.checksum, local.checksum);
  const same = await plan(later, { revision: 2, backup: local }, base);
  assert.equal(same.action, 'equal');
  assert.equal(same.confirmedBase.digest, base.digest);
  assert.equal((await plan(local, null, base)).reason, 'remote-missing');
  assert.equal(
    (await plan(local, { revision: 1, backup: await save(changed('collision', 1)) }, base)).reason,
    'remote-revision-invalid',
  );
  const next = await save(changed('harvest', 1));
  const push = await plan(next, { revision: 1, backup: local }, base);
  const args = {
    scope,
    plan: push,
    localDigest: push.localDigest,
    remoteDigest: push.localDigest,
    revision: 2,
  };
  assert.deepEqual(sync.confirmedGroveSyncBase(args), {
    scope,
    revision: 2,
    digest: push.localDigest,
  });
  assert.throws(() => sync.confirmedGroveSyncBase({ ...args, revision: 1 }));
  assert.throws(() => sync.confirmedGroveSyncBase({ ...args, scope: 'other' }));
  assert.throws(() => sync.confirmedGroveSyncBase({ ...args, remoteDigest: base.digest }));
  await assert.rejects(plan(local, { revision: 1, backup: local }, { ...base, scope: 'other' }));
});

function stores(initialRemote = null) {
  let remote = initialRemote;
  const copy = (item) => structuredClone(item);
  const data = (file) => file?.data;
  const remoteStore = {
    read: async (target) => {
      assert.equal(target, scope);
      return copy(remote);
    },
    cas: async (target, { expectedRevision, backup }) => {
      assert.equal(target, scope);
      if ((remote?.revision ?? 0) !== expectedRevision) return { ok: false };
      remote = { revision: expectedRevision + 1, backup: copy(backup) };
      return { ok: true, revision: remote.revision };
    },
  };
  const localStore = (file) => {
    let saved = { backup: copy(file), base: null };
    return {
      read: async (target) => {
        assert.equal(target, scope);
        return copy(saved);
      },
      commit: async (target, { expectedBackup, expectedBase, nextBackup, confirmedBase }) => {
        assert.equal(target, scope);
        if (
          JSON.stringify(data(saved.backup)) !== JSON.stringify(data(expectedBackup)) ||
          JSON.stringify(saved.base) !== JSON.stringify(expectedBase)
        )
          return false;
        saved = { backup: copy(nextBackup ?? saved.backup), base: copy(confirmedBase) };
        return true;
      },
      edit: (backup) => {
        saved.backup = copy(backup);
      },
    };
  };
  return { localStore, remoteStore };
}

test('two simulated account devices transfer exact rights and alternate revisions without rerolls', async () => {
  const { sync, save, local, empty, changed } = await fixture();
  const { remoteStore, localStore } = stores();
  const phone = localStore(local);
  const pc = localStore(empty);
  const run = (localStore) =>
    sync.synchronizeGrove({ scope, localStore, remoteStore, now: now + 200, qualificationIds });
  assert.equal((await run(phone)).action, 'synced');
  assert.equal((await run(pc)).action, 'synced');
  assert.deepEqual((await pc.read(scope)).backup.data, (await phone.read(scope)).backup.data);
  pc.edit(await save(changed('pc-harvest', 1)));
  assert.equal((await run(pc)).action, 'synced');
  assert.equal((await run(phone)).action, 'synced');
  assert.deepEqual((await pc.read(scope)).backup.data, (await phone.read(scope)).backup.data);
  assert.equal((await remoteStore.read(scope)).revision, 2);
  assert.equal((await run(pc)).action, 'synced');
  assert.equal((await remoteStore.read(scope)).revision, 2);
});

test('server CAS race, local mutation and missing confirmation never mark synchronization complete', async () => {
  const { sync, local, empty, changed, save } = await fixture();
  const next = await save(changed('pc-harvest', 1));
  const { localStore, remoteStore } = stores();
  const pc = localStore(local);
  const run = (localStore, remoteStore) =>
    sync.synchronizeGrove({ scope, localStore, remoteStore, now: now + 200, qualificationIds });
  const stale = { ...remoteStore, cas: async () => ({ ok: false }) };
  assert.equal((await run(pc, stale)).reason, 'remote-cas-rejected');
  assert.equal((await pc.read(scope)).base, null);
  assert.equal((await run(pc, remoteStore)).action, 'synced');
  pc.edit(next);
  const unconfirmed = {
    ...remoteStore,
    cas: async () => ({ ok: true, revision: 2 }),
  };
  assert.equal((await run(pc, unconfirmed)).reason, 'remote-write-unconfirmed');
  assert.equal((await pc.read(scope)).base.revision, 1);
  const phone = localStore(empty);
  const read = remoteStore.read;
  const active = {
    ...remoteStore,
    read: async (target) => {
      phone.edit(next);
      return read(target);
    },
  };
  assert.equal((await run(phone, active)).reason, 'local-content-changed');
  assert.equal((await phone.read(scope)).base, null);
  assert.deepEqual((await phone.read(scope)).backup.data, next.data);
});

test('a valid older forest cannot undo a harvest in either direction', async () => {
  const { plan, save, changed, local } = await fixture();
  const spent = await save(changed('spent', 1));
  const remote = { revision: 3, backup: spent };
  const base = (await plan(spent, remote)).confirmedBase;
  assert.equal((await plan(local, remote, base)).action, 'conflict');
  assert.equal((await plan(spent, { revision: 4, backup: local }, base)).action, 'conflict');
});

test('timer history alone cannot erase a forest, but a matching subset can bootstrap', async () => {
  const { plan, save, initial, local, base } = await fixture();
  const history = await save({ sessions: initial.sessions });
  const remote = { revision: 1, backup: local };
  assert.equal((await plan(history, remote, base)).action, 'conflict');
  assert.equal((await plan(local, { revision: 2, backup: history }, base)).action, 'conflict');
  assert.equal((await plan(history, remote)).action, 'pull');
  const fork = await save({ sessions: [{ ...initial.sessions[0], subject: '別の記録' }] });
  assert.equal((await plan(fork, remote)).action, 'conflict');
});

test('timer edits retain the original interval and cannot roll back on reconnect', async () => {
  const { plan, save, initial, local, base } = await fixture();
  const [, , core] = await modules;
  const edited = structuredClone(initial);
  core.saveManualSession(edited, {
    ...initial.sessions[0],
    subject: '修正',
    now: now + 1,
    edit: true,
  });
  const backup = await save(edited);
  assert.equal((await plan(backup, { revision: 1, backup: local }, base)).action, 'push');
  const remote = { revision: 2, backup };
  const confirmed = (await plan(backup, remote)).confirmedBase;
  assert.equal((await plan(local, remote, confirmed)).action, 'conflict');
});

test('verified animal collections sync both ways without reviving spent HP or changing workouts', async () => {
  const { sync, initial, save, plan, empty } = await fixture();
  const [, , , , ecosystem, log] = await modules;
  log.logExercise(
    initial,
    scope,
    { id: 'run0', at: now, kind: '筋トレ', amount: 1, unit: '件' },
    now,
    0,
  );
  const animal = initial.grove.ecosystem.animals[0];
  assert.equal(animal.hp, 20);
  const original = await save(initial);
  const { localStore, remoteStore } = stores();
  const pc = localStore(original);
  const phone = localStore(empty);
  const run = (localStore) =>
    sync.synchronizeGrove({ scope, localStore, remoteStore, now: now + 200, qualificationIds });
  for (const device of [pc, phone]) assert.equal((await run(device)).action, 'synced');
  for (const [step, source, destination] of [
    [1, phone, pc],
    [2, pc, phone],
  ]) {
    initial.grove.ecosystem = ecosystem.collectAnimalMaterial(
      initial.grove.ecosystem,
      { id: 'collect-' + step, scope, animalId: animal.id, at: now + step },
      now + step,
    );
    log.syncTrees(initial, scope, now + step);
    const file = await save(initial);
    source.edit(file);
    for (const device of [source, destination, source, destination]) {
      assert.equal((await run(device)).action, 'synced');
      assert.deepEqual((await device.read(scope)).backup.data, file.data);
    }
    const remote = await remoteStore.read(scope);
    assert.equal(remote.revision, step + 1);
    const game = remote.backup.data.grove.ecosystem;
    assert.equal(game.animals[0].hp, step === 1 ? 10 : 0);
    assert.equal(game.animals[0].status, step === 1 ? 'active' : 'resting');
    assert.deepEqual(Object.values(game.inventory), step === 1 ? [] : [1]);
    const { base } = await source.read(scope);
    assert.equal((await plan(original, remote, base)).reason, 'history-regression');
    assert.equal(
      (await plan(file, { revision: step + 2, backup: original }, base)).reason,
      'history-regression',
    );
    for (const mutate of [
      (rows) => rows.pop(),
      (rows) => rows[0].amount++,
      (rows) => rows[0].animal.hp++,
      (rows) => (rows[0].animal.id = 'animal:other'),
    ]) {
      const changed = structuredClone(initial);
      changed.groveLog.workouts = structuredClone(changed.groveLog.workouts);
      mutate(changed.groveLog.workouts);
      assert.equal((await plan(await save(changed), remote, base)).reason, 'history-regression');
    }
  }
});

test('HOME cannot reissue credits after offline edits or a stale nonempty snapshot', async () => {
  const { sync, initial, save, local, changed } = await fixture();
  const { harvestFromHome } = await import('../../frontend/study/grove-explore.mjs');
  const { localStore, remoteStore } = stores();
  const pc = localStore(local);
  const phone = localStore(local);
  const run = (localStore) =>
    sync.synchronizeGrove({ scope, localStore, remoteStore, now: now + 200, qualificationIds });
  for (const device of [pc, phone]) assert.equal((await run(device)).action, 'synced');
  const offline = await save(changed('offline', 1));
  phone.edit(offline);
  initial.homeHarvestTarget = 'all';
  assert.equal(harvestFromHome(initial, scope, now + 1), 2);
  const spent = await save(initial);
  pc.edit(spent);
  assert.equal((await run(pc)).action, 'synced');
  assert.equal((await run(phone)).reason, 'concurrent-changes');
  assert.deepEqual((await phone.read(scope)).backup, offline);
  pc.edit(local);
  assert.equal((await run(pc)).reason, 'history-regression');
  assert.deepEqual(await remoteStore.read(scope), { revision: 2, backup: spent });
  phone.edit(local);
  assert.equal((await run(phone)).action, 'synced');
  const received = (await phone.read(scope)).backup.data;
  assert.equal(harvestFromHome({ ...received, homeHarvestTarget: 'all' }, scope, now + 2), 0);
  assert.deepEqual(received, spent.data);
});

test('conflict review requires an exact archive and never revives a spent harvest', async () => {
  const { sync, base, save, changed, local } = await fixture();
  const phone = await save(changed('phone', 1));
  const pc = await save(changed('pc', 1));
  let remote = { revision: 2, backup: await save(changed('other', 2)) };
  let writes = 0;
  const review = () =>
    sync.reviewGroveConflict({
      scope,
      now: () => now + 200,
      qualificationIds,
      localStore: {
        read: async () => ({ backup: phone, base }),
        commit: async () => {
          writes++;
          return false;
        },
      },
      remoteStore: { read: async () => remote },
    });
  assert.equal((await review()).acceptShared, undefined);
  remote = { revision: 2, backup: pc };
  const choice = await review();
  await assert.rejects(choice.acceptShared(pc), /バックアップ/);
  remote = { revision: 2, backup: local };
  await assert.rejects(choice.acceptShared(phone), /クラウド/);
  assert.equal(writes, 0);
  remote = { revision: 2, backup: pc };
  await assert.rejects(choice.acceptShared(phone), /端末の森/);
  assert.equal(writes, 1);
});

test('asymmetric conflict can adopt shared only after both exact archives without rewriting cloud', async () => {
  const { sync, initial, local, save, changed } = await fixture();
  const [, backup, core, adapter, , log] = await modules;
  const copy = structuredClone(initial);
  const later = now + 25 * 60_000 + 1;
  copy.sessions.push({
    id: 'local-only',
    qualification: 'met',
    subject: '',
    mode: 'nexus',
    review: false,
    start: now + 1,
    end: later,
  });
  adapter.enqueueGroveStudy(copy, 'local-only');
  adapter.claimGroveStudy(copy, scope, 'sync-seed', later);
  log.syncTrees(copy, scope, later);
  const deviceArchive = await save(copy, later + 100);
  const cloudArchive = await save(changed('remote-harvest', 1));
  assert.equal(deviceArchive.data.sessions.length, 2);
  assert.equal(deviceArchive.data.grove.ecosystem.trees.length, 4);
  assert.equal(cloudArchive.data.sessions.length, 1);
  assert.equal(cloudArchive.data.grove.ecosystem.trees.length, 3);
  assert.equal(
    cloudArchive.data.grove.ecosystem.events.filter((e) => e.type === 'harvest').length,
    1,
  );
  const { localStore, remoteStore } = stores({ revision: 1, backup: local });
  const phone = localStore(local),
    pc = localStore(local),
    third = localStore(local);
  const run = (store) =>
    sync.synchronizeGrove({
      scope,
      localStore: store,
      remoteStore,
      now: later + 200,
      qualificationIds,
    });
  for (const device of [phone, pc, third]) assert.equal((await run(device)).action, 'synced');
  phone.edit(deviceArchive);
  pc.edit(cloudArchive);
  assert.equal((await run(pc)).action, 'synced');
  assert.equal((await run(phone)).reason, 'concurrent-changes');
  const before = await phone.read(scope);
  const remote = await remoteStore.read(scope);
  let cloudWrites = 0;
  const originalCas = remoteStore.cas;
  remoteStore.cas = async (...args) => {
    cloudWrites++;
    return originalCas(...args);
  };
  const review = () =>
    sync.reviewGroveConflict({
      scope,
      localStore: phone,
      remoteStore,
      now: () => later + 200,
      qualificationIds,
    });
  const choice = await review();
  assert.equal(choice.acceptShared, undefined);
  const accept = choice.acceptSharedAfterArchives;
  assert.equal(typeof accept, 'function');
  await assert.rejects(accept(deviceArchive));
  await assert.rejects(accept(cloudArchive, deviceArchive));
  await assert.rejects(accept(deviceArchive, local));
  await assert.rejects(accept({ ...deviceArchive, checksum: 'invalid' }, cloudArchive));
  assert.deepEqual(await phone.read(scope), before);
  assert.deepEqual(await remoteStore.read(scope), remote);
  const originalRead = remoteStore.read;
  remoteStore.read = async (...args) => ({
    ...(await originalRead(...args)),
    revision: remote.revision + 1,
  });
  await assert.rejects(accept(deviceArchive, cloudArchive), /クラウドの森/);
  remoteStore.read = originalRead;
  phone.edit(local);
  await assert.rejects(accept(deviceArchive, cloudArchive), /端末の森/);
  phone.edit(deviceArchive);
  await accept(deviceArchive, cloudArchive);
  assert.deepEqual((await phone.read(scope)).backup.data, remote.backup.data);
  assert.deepEqual((await phone.read(scope)).base, (await pc.read(scope)).base);
  await assert.rejects(accept(deviceArchive, cloudArchive), /端末の森/);
  for (const device of [third, phone, pc]) {
    assert.equal((await run(device)).action, 'synced');
    assert.deepEqual((await device.read(scope)).backup.data, remote.backup.data);
  }
  assert.deepEqual(await remoteStore.read(scope), remote);
  assert.equal(cloudWrites, 0);
  // Archives are intact and restorable in an isolated empty ledger. They do
  // not provide in-place undo after choosing a different nonempty forest.
  const data = await backup.verifyGroveBackup(deviceArchive, scope, later + 200, qualificationIds);
  const empty = core.emptyLedger();
  backup.restoreVerifiedGroveBackup(empty, data, scope, later + 200, qualificationIds);
  assert.deepEqual((await save(empty, later + 100)).data, deviceArchive.data);
  const nonempty = structuredClone(remote.backup.data);
  assert.throws(
    () => backup.restoreVerifiedGroveBackup(nonempty, data, scope, later + 200, qualificationIds),
    /既存の森/,
  );
  assert.deepEqual(nonempty, remote.backup.data);
});

test('meadow coordinates synchronize exactly; concurrent placement choices remain conflicts', async () => {
  const { plan, initial, local, base, save } = await fixture();
  const [, , , , ecosystem] = await modules;
  const { planMeadowLayout } = await import('../../frontend/study/grove-planting.mjs');
  const state = initial.grove.ecosystem;
  const previous = ecosystem.groundMeadowLayout(state, 0);
  const ids = state.trees.map((tree) => tree.id);
  const candidates = [];
  for (let y = 4500; y <= 8500; y += 500) {
    for (let x = 1500; x <= 8500; x += 1000) {
      const target = { x, y };
      try {
        planMeadowLayout({
          activeIds: ids,
          baselineIds: ids,
          previous,
          treeId: ids[0],
          mode: 'manual',
          target,
          seed: state.seed,
        });
        candidates.push(target);
      } catch {
        // Rejected terrain or another plant's mature footprint.
      }
    }
  }
  assert.ok(candidates.length >= 2);
  const moved = (id, target) => {
    const copy = structuredClone(initial);
    copy.grove.ecosystem = ecosystem.placeMeadowTree(
      copy.grove.ecosystem,
      { scope, id, island: 0, treeId: ids[0], mode: 'manual', target, at: now + 1 },
      now + 1,
    );
    return copy;
  };
  const phone = await save(moved('phone-place', candidates[0]));
  const pc = await save(moved('pc-place', candidates[1]));
  assert.equal((await plan(phone, { revision: 1, backup: local }, base)).action, 'push');
  assert.equal((await plan(local, { revision: 2, backup: phone }, base)).action, 'pull');
  const result = await plan(phone, { revision: 2, backup: pc }, base);
  assert.equal(result.action, 'conflict');
  assert.equal(result.reason, 'concurrent-changes');
  const position = ecosystem.groundMeadowLayout(phone.data.grove.ecosystem, 0)[0].position;
  assert.deepEqual({ x: position.x, y: position.y }, candidates[0]);
  assert.deepEqual(
    ecosystem.groundMeadowLayout(phone.data.grove.ecosystem, 0).slice(1),
    previous.slice(1),
  );
});
