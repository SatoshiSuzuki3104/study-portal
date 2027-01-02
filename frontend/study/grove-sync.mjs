// Pure synchronization decision layer. Authenticated transport and durable
// IDB application are separate: a decision never mutates either replica.
import { createGroveBackup, verifyGroveBackup } from './grove-backup.mjs';
import { emptyGrove } from './grove-log.mjs';
import { createEcosystem } from './grove-ecosystem.mjs';

const HEX = /^[0-9a-f]{64}$/;
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonical(value[key])]),
    );
  return value;
}
function serialize(value) {
  return JSON.stringify(canonical(value));
}
async function replica(file, scope, now, qualificationIds) {
  const data = await verifyGroveBackup(file, scope, now, qualificationIds);
  // The file checksum includes its export date. The replica digest does not:
  // exporting an unchanged forest must never generate a new revision.
  const text = serialize({ scope, data });
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  const digest = Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  return { data, digest };
}
function pristine(data) {
  return !data.sessions.length && emptyForest(data);
}
function emptyForest(data) {
  if (data.groveStudyQueue?.length) return false;
  if (data.groveLog && serialize(data.groveLog) !== serialize(emptyGrove())) return false;
  if (!data.grove) return true;
  const game = data.grove;
  return (
    game.ms === 0 &&
    !game.claimed.length &&
    serialize(game.ecosystem) ===
      serialize(createEcosystem(game.ecosystem.scope, game.ecosystem.seed))
  );
}
// verifyGroveBackup has already replayed the ecosystem HP, status and lot
// transitions. syncTrees mirrors those animals into otherwise immutable workouts.
function retainsWorkouts(previous, next) {
  const before = previous.groveLog?.workouts ?? [];
  const after = next.groveLog?.workouts ?? [];
  if (before.length > after.length) return false;
  const oldGame = previous.grove?.ecosystem;
  const game = next.grove?.ecosystem;
  const oldAnimals = new Map(oldGame?.animals.map((animal) => [animal.id, animal]));
  const animals = new Map(game?.animals.map((animal) => [animal.id, animal]));
  const collected = new Set();
  for (const event of game?.events.slice(oldGame?.events.length ?? 0) ?? [])
    if (event.type === 'collect') collected.add(event.animalId);
  return before.every((workout, index) => {
    const updated = after[index];
    const id = workout.animal?.id;
    if (!id || !collected.has(id)) return serialize(workout) === serialize(updated);
    const animal = animals.get(id);
    if (
      !animal ||
      id !== 'animal:' + workout.id ||
      serialize(oldAnimals.get(id)) !== serialize(workout.animal) ||
      serialize(animal) !== serialize(updated.animal)
    )
      return false;
    return (
      serialize({
        ...workout,
        animal: { ...workout.animal, hp: animal.hp, status: animal.status },
      }) === serialize(updated)
    );
  });
}

// A newer transport revision can still contain an older offline snapshot.
function retainsHistory(previous, next) {
  const prefix = (before = [], after = []) =>
    before.length <= after.length && serialize(before) === serialize(after.slice(0, before.length));
  if (previous.grove && !emptyForest(previous)) {
    if (
      !next.grove ||
      next.grove.ms < previous.grove.ms ||
      (previous.grove.ecosystem.growthClockMs !== undefined &&
        !(next.grove.ecosystem.growthClockMs >= previous.grove.ecosystem.growthClockMs)) ||
      previous.grove.ecosystem.seed !== next.grove.ecosystem.seed ||
      !prefix(previous.grove.claimed, next.grove.claimed) ||
      !prefix(previous.grove.ecosystem.events, next.grove.ecosystem.events)
    )
      return false;
  }
  if (!prefix(previous.groveStudyQueue, next.groveStudyQueue)) return false;
  if (!retainsWorkouts(previous, next)) return false;
  for (const key of ['plants', 'archive', 'archivedSources'])
    if (!prefix(previous.groveLog?.[key], next.groveLog?.[key])) return false;
  const rows = new Map(next.sessions.map((row) => [row.id, row]));
  return previous.sessions.every((row) => {
    const updated = rows.get(row.id);
    if (!updated || updated.mode !== row.mode) return false;
    if (serialize(row) === serialize(updated)) return true;
    const prior = updated.revisions?.[row.revisions?.length ?? 0];
    return (
      prior &&
      prefix(row.revisions, updated.revisions) &&
      ['start', 'end', 'subject', 'qualification', 'review'].every((key) => prior[key] === row[key])
    );
  });
}

const revisionValid = (value) => Number.isSafeInteger(value) && value > 0;

// remote === undefined means read failed/unavailable; remote === null means
// the authenticated server explicitly confirmed there is no saved forest.
// base is the last *confirmed* common content at its remote revision.
export async function planGroveSync({ scope, local, remote, base, now, qualificationIds }) {
  if (!scope || scope === 'guest' || scope === 'grove-demo')
    return { action: 'unavailable', reason: 'account-required' };
  if (remote === undefined) return { action: 'unavailable', reason: 'remote-unconfirmed' };
  if (
    base != null &&
    (base.scope !== scope ||
      !revisionValid(base.revision) ||
      typeof base.digest !== 'string' ||
      !HEX.test(base.digest))
  )
    throw Error('森の同期基準が不正です。既存記録は保持します。');
  const here = await replica(local, scope, now, qualificationIds);
  if (remote === null) {
    if (base)
      return { scope, action: 'conflict', reason: 'remote-missing', localDigest: here.digest };
    return {
      scope,
      action: pristine(here.data) ? 'idle' : 'push',
      reason: 'first-sync',
      expectedRevision: 0,
      localDigest: here.digest,
    };
  }
  if (!revisionValid(remote.revision)) throw Error('同期先の改訂番号が不正です');
  const there = await replica(remote.backup, scope, now, qualificationIds);
  const result = {
    scope,
    expectedRevision: remote.revision,
    localDigest: here.digest,
    remoteDigest: there.digest,
  };
  if (
    base &&
    (remote.revision < base.revision ||
      (remote.revision === base.revision && there.digest !== base.digest))
  )
    return { ...result, action: 'conflict', reason: 'remote-revision-invalid' };
  if (here.digest === there.digest) {
    return {
      ...result,
      action: 'equal',
      confirmedBase: { scope, revision: remote.revision, digest: there.digest },
    };
  }
  if (!base) {
    if (pristine(here.data)) return { ...result, action: 'pull', reason: 'empty-local' };
    if (pristine(there.data)) return { ...result, action: 'push', reason: 'empty-remote' };
    // First synchronization may migrate an empty device. Two non-empty
    // histories may have spent the same rights: neither can overwrite the other.
    if (emptyForest(here.data) && !emptyForest(there.data) && retainsHistory(here.data, there.data))
      return { ...result, action: 'pull', reason: 'empty-local' };
    if (emptyForest(there.data) && !emptyForest(here.data) && retainsHistory(there.data, here.data))
      return { ...result, action: 'push', reason: 'empty-remote' };
    return { ...result, action: 'conflict', reason: 'first-sync-diverged' };
  }
  if (pristine(here.data) || pristine(there.data))
    return { ...result, action: 'conflict', reason: 'unexpected-empty' };
  if (
    (here.digest === base.digest && !retainsHistory(here.data, there.data)) ||
    (there.digest === base.digest && !retainsHistory(there.data, here.data))
  )
    return { ...result, action: 'conflict', reason: 'history-regression' };
  if (here.digest === base.digest) return { ...result, action: 'pull', reason: 'remote-only' };
  if (there.digest === base.digest) return { ...result, action: 'push', reason: 'local-only' };
  return { ...result, action: 'conflict', reason: 'concurrent-changes' };
}

// Only the exact verified state read by the planner may be used in a write.
// The caller must also use expectedRevision for server CAS, and recheck the
// exact local data (synchronous equality) in its IDB write transaction before
// applying a remote copy. A hash computed before the transaction is insufficient.
export function confirmedGroveSyncBase({ scope, plan, localDigest, remoteDigest, revision }) {
  if (
    !scope ||
    scope === 'guest' ||
    plan?.scope !== scope ||
    !revisionValid(revision) ||
    !['pull', 'push', 'equal'].includes(plan?.action) ||
    !HEX.test(localDigest) ||
    localDigest !== remoteDigest ||
    (plan.action === 'push'
      ? revision !== plan.expectedRevision + 1 || localDigest !== plan.localDigest
      : revision !== plan.expectedRevision || localDigest !== plan.remoteDigest)
  )
    throw Error('同期完了を確認できません。以前の同期基準を保持します。');
  return { scope, revision, digest: localDigest };
}

// Transport-neutral protocol. Both adapters MUST check the current authenticated
// scope for every operation. local.commit is one IDB transaction that verifies
// the expected content and base, applies the optional replacement and records
// the new base together; false means a local race, not a successful sync.
// remote.cas must perform a server-side compare-and-swap, never a blind upsert.
export async function synchronizeGrove({ scope, localStore, remoteStore, now, qualificationIds }) {
  if (!scope || scope === 'guest' || scope === 'grove-demo')
    return { action: 'unavailable', reason: 'account-required' };
  const currentTime = () => (typeof now === 'function' ? now() : now);
  const local = await localStore.read(scope);
  if (!local) return { action: 'unavailable', reason: 'local-unconfirmed' };
  const remote = await remoteStore.read(scope);
  const plan = await planGroveSync({
    scope,
    local: local.backup,
    remote,
    base: local.base,
    now: currentTime(),
    qualificationIds,
  });
  if (!['equal', 'push', 'pull'].includes(plan.action)) return plan;
  if (
    plan.action === 'equal' &&
    local.base?.revision === remote.revision &&
    local.base.digest === plan.localDigest
  )
    return { ...plan, action: 'synced' };
  let confirmed = remote;
  if (plan.action === 'push') {
    const write = await remoteStore.cas(scope, {
      expectedRevision: plan.expectedRevision,
      backup: local.backup,
    });
    if (!write?.ok || write.revision !== plan.expectedRevision + 1)
      return { ...plan, action: 'retry', reason: 'remote-cas-rejected' };
    confirmed = await remoteStore.read(scope);
    if (!confirmed || confirmed.revision !== write.revision)
      return { ...plan, action: 'retry', reason: 'remote-write-unconfirmed' };
  }
  const verified = await replica(confirmed.backup, scope, currentTime(), qualificationIds);
  const expectedDigest = plan.action === 'push' ? plan.localDigest : plan.remoteDigest;
  if (verified.digest !== expectedDigest)
    return { ...plan, action: 'retry', reason: 'remote-content-changed' };
  const confirmedBase = confirmedGroveSyncBase({
    scope,
    plan,
    localDigest: expectedDigest,
    remoteDigest: verified.digest,
    revision: confirmed.revision,
  });
  const committed = await localStore.commit(scope, {
    expectedBackup: local.backup,
    expectedBase: local.base,
    nextBackup: plan.action === 'pull' ? confirmed.backup : undefined,
    confirmedBase,
  });
  if (committed !== true) return { ...plan, action: 'retry', reason: 'local-content-changed' };
  return { ...plan, action: 'synced', confirmedBase };
}

const replicaFields = ['sessions', 'grove', 'groveStudyQueue', 'groveLog'];
function ledgerReplica(ledger) {
  return Object.fromEntries(
    replicaFields.filter((key) => ledger[key] !== undefined).map((key) => [key, ledger[key]]),
  );
}

// Real roadmap IDB adapter. Active timers and unauthenticated scopes are never sent.
// Atomic IDB commit preserves all unrelated roadmap fields and the prior copy
// if either the scope, backup content or confirmed base changed during a read.
export function createGroveLocalStore({ repository, currentScope, clock, qualificationIds }) {
  const eligible = (scope) =>
    typeof scope === 'string' &&
    scope.length > 0 &&
    scope !== 'guest' &&
    scope !== 'grove-demo' &&
    scope === currentScope();
  return {
    async read(scope) {
      if (!eligible(scope)) return null;
      const saved = await repository.read(scope);
      if (!eligible(scope) || saved.active) return null;
      const backup = await createGroveBackup(saved, scope, clock(), qualificationIds);
      if (!eligible(scope)) return null;
      return { backup, base: saved.groveSyncBase ?? null };
    },
    async commit(scope, { expectedBackup, expectedBase, nextBackup, confirmedBase }) {
      if (!eligible(scope)) return false;
      const timestamp = clock();
      const expected = await replica(expectedBackup, scope, timestamp, qualificationIds);
      const next = nextBackup
        ? await replica(nextBackup, scope, timestamp, qualificationIds)
        : expected;
      if (
        confirmedBase?.scope !== scope ||
        !revisionValid(confirmedBase.revision) ||
        confirmedBase.digest !== next.digest ||
        (expectedBase != null &&
          (expectedBase.scope !== scope ||
            !revisionValid(expectedBase.revision) ||
            confirmedBase.revision < expectedBase.revision ||
            (confirmedBase.revision === expectedBase.revision &&
              confirmedBase.digest !== expectedBase.digest)))
      )
        throw Error('同期先の状態と同期基準が一致しません');
      if (!eligible(scope)) return false;
      const race = Error('同期中に端末の森が変わりました');
      try {
        await repository.update(scope, (saved) => {
          if (
            !eligible(scope) ||
            saved.active ||
            serialize(saved.groveSyncBase ?? null) !== serialize(expectedBase ?? null) ||
            serialize(ledgerReplica(saved)) !== serialize(expected.data)
          )
            throw race;
          // All payload fields have already passed the full backup validator.
          // Replacing them together avoids combining unrelated resource ledgers.
          if (nextBackup)
            for (const key of replicaFields) {
              if (Object.hasOwn(next.data, key)) saved[key] = structuredClone(next.data[key]);
              else delete saved[key];
            }
          saved.groveSyncBase = structuredClone(confirmedBase);
        });
      } catch (error) {
        if (error === race) return false;
        throw error;
      }
      return true;
    },
  };
}

// Only a deliberate, verified local replacement may reconcile two draws
// against the same harvest credit. Never relax the automatic sync rules.
function spentHistory(data) {
  if (!data.grove) return data;
  const ecosystem = data.grove.ecosystem;
  const events = ecosystem.events.map((event) =>
    event.type === 'harvest' ? { type: 'harvest', ordinal: event.ordinal } : event,
  );
  return { ...data, grove: { ...data.grove, ecosystem: { ...ecosystem, events } } };
}

export async function reviewGroveConflict({
  scope,
  localStore,
  remoteStore,
  now,
  qualificationIds,
}) {
  const local = await localStore.read(scope);
  if (!local) throw Error('計測と保存が終わってから再確認してください。');
  const remote = await remoteStore.read(scope);
  const plan = await planGroveSync({
    scope,
    local: local.backup,
    base: local.base,
    remote,
    now: now(),
    qualificationIds,
  });
  if (plan.action !== 'conflict') throw Error('同期状態が変わりました。再同期してください。');
  const review = { local: local.backup, shared: remote?.backup };
  if (
    !['concurrent-changes', 'first-sync-diverged'].includes(plan.reason) ||
    emptyForest(remote.backup.data)
  )
    return review;
  const retainsLocalHistory = retainsHistory(
    spentHistory(local.backup.data),
    spentHistory(remote.backup.data),
  );
  const applyShared = async (archive, sharedArchive) => {
    const saved = await replica(archive, scope, now(), qualificationIds);
    if (saved.digest !== plan.localDigest)
      throw Error('この端末の最新のバックアップを選んでください。');
    if (!retainsLocalHistory) {
      const savedShared = await replica(sharedArchive, scope, now(), qualificationIds);
      if (savedShared.digest !== plan.remoteDigest)
        throw Error('クラウドの最新のバックアップを選んでください。');
    }
    const latest = await remoteStore.read(scope);
    if (
      latest?.revision !== plan.expectedRevision ||
      (await replica(latest.backup, scope, now(), qualificationIds)).digest !== plan.remoteDigest
    )
      throw Error('クラウドの森が変わりました。もう一度比較してください。');
    const ok = await localStore.commit(scope, {
      expectedBackup: local.backup,
      expectedBase: local.base,
      nextBackup: latest.backup,
      confirmedBase: { scope, revision: latest.revision, digest: plan.remoteDigest },
    });
    if (!ok) throw Error('端末の森が変わりました。もう一度比較してください。');
  };
  // Divergent history cannot be combined without reviving resource rights.
  // Only an explicit local replacement after verifying BOTH archives is allowed.
  // Automatic sync and server writes remain unchanged.
  return retainsLocalHistory
    ? { ...review, acceptShared: applyShared }
    : { ...review, acceptSharedAfterArchives: applyShared };
}
