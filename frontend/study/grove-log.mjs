// Optional extension of the account's ledger, committed in the same IDB transaction.
import { claimGroveStudy } from './grove-mvp.mjs';
import { jstDate, timeByDay } from './roadmap-core.mjs';
import {
  createEcosystem,
  islandBiome,
  rewardStudyTree,
  rewardExerciseAnimal,
  TREES_PER_ISLAND,
  TREE_REWARD_MS,
} from './grove-ecosystem.mjs';
import { TREE_SPECIES, seasonForMonth, treeCandidates } from './grove-tree-catalog.mjs';
import { SPECIES, variantAppearance } from './grove-catalog.mjs';

export const TREE_MS = TREE_REWARD_MS;
export const EXERCISES = [
  'ウォーキング',
  'ランニング',
  '自転車',
  'ストレッチ',
  'スクワット',
  '腕立て伏せ',
  '腹筋',
  '筋トレ',
  'その他',
];
export const seasons = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
const pools = new Map();
export function candidates(island, at) {
  const biome = islandBiome(island);
  const season = seasonForMonth(Number(jstDate(at).slice(5, 7)));
  const key = biome.id + season;
  if (!pools.has(key)) pools.set(key, treeCandidates(biome.id, season));
  return pools.get(key);
}
export const trees = TREE_SPECIES;
const names = new Map(trees.map((tree) => [tree.id, tree.name]));
export function animalName(row) {
  const species = SPECIES.find((item) => item.id === row.animal.speciesId);
  return variantAppearance(species.biomeId, row.animal.variantId).name + 'の' + species.name;
}
export function emptyGrove() {
  return { version: 1, plants: [], workouts: [] };
}
export function validGrove(game) {
  return game?.version === 1 && Array.isArray(game.plants) && Array.isArray(game.workouts);
}

// Keep a lifetime high-water mark. A correction changes study totals, never rerolls a discovery.
export function syncTrees(saved, scope, now) {
  const game = (saved.groveLog ??= emptyGrove());
  if (!validGrove(game)) return;
  // The playable ecosystem owns all live rewards. The older timer display retains
  // commemorative trees for history that never entered the real credit queue.
  const queue = new Set((saved.groveStudyQueue || []).map((e) => e.id));
  for (const id of game.archivedSources || []) queue.add(id);
  const real = saved.grove?.ecosystem;
  if (real) {
    const logged = new Set(game.workouts.map((w) => w.id));
    const animals = new Map(real.animals.map((a) => [a.id, a]));
    for (const event of real.events) {
      if (event.type !== 'exercise' || logged.has(event.sourceId)) continue;
      game.workouts.push({
        id: event.sourceId,
        at: event.at,
        kind: '筋トレ',
        amount: 1,
        unit: '件',
        animal: animals.get(event.animalId) ?? null,
      });
    }
    for (const w of game.workouts)
      if (w.animal && animals.has(w.animal.id)) w.animal = animals.get(w.animal.id);
  }
  const records = saved.sessions.filter((s) => !queue.has(s.id) && s.end <= now && !s.review);
  const total = [...timeByDay(records).values()].reduce((a, b) => a + b, 0);
  if (total < (game.plants.length + 1) * TREE_MS) return;
  let elapsed = 0;
  const covered = [];
  for (const row of records.sort((a, b) => a.end - b.end)) {
    // Synchronized histories can overlap. Merge the already counted tail in
    // chronological end order so each elapsed millisecond earns at most one tree.
    let start = row.start;
    let replaced = 0;
    while (covered.length && covered.at(-1).end >= start) {
      const previous = covered.pop();
      replaced += previous.end - previous.start;
      start = Math.min(start, previous.start);
    }
    covered.push({ start, end: row.end });
    elapsed += row.end - start - replaced;
    while ((game.plants.length + 1) * TREE_MS <= Math.min(elapsed, total)) {
      const ordinal = game.plants.length + 1;
      const island = Math.floor((ordinal - 1) / TREES_PER_ISLAND);
      // A bounded draw context avoids cloning the entire lifetime collection for each old tree.
      const context = createEcosystem(scope, 'study.' + row.start);
      context.earnedTrees = ordinal;
      const result = rewardStudyTree(
        context,
        { scope, id: 'tree:' + ordinal, at: row.end, ordinal, island, confirmed: true },
        now,
      );
      game.plants.push({
        at: row.end,
        sourceId: row.id,
        mode: row.mode,
        speciesId: result.trees[0].speciesId,
      });
    }
  }
}

export function collection(game, ecosystem) {
  const history = game.plants.map((plant, i) => ({
    ...plant,
    island: Math.floor(i / TREES_PER_ISLAND),
  }));
  for (const tree of [...(ecosystem?.trees || []), ...(game.archive || [])])
    history.push({
      speciesId: tree.speciesId,
      at: tree.obtainedAt,
      island: tree.island,
      mode: tree.id.startsWith('tree:fusion:') ? 'fusion' : 'timer',
      status: tree.status,
    });
  return history.sort((a, b) => a.at - b.at);
}

export function logExercise(saved, scope, entry, now, island) {
  const game = (saved.groveLog ??= emptyGrove());
  const { id, at, kind, amount, unit } = entry;
  if (
    !validGrove(game) ||
    !Number.isSafeInteger(at) ||
    at <= 0 ||
    at > now ||
    !EXERCISES.includes(kind) ||
    !['分', '回', '件'].includes(unit) ||
    !Number.isSafeInteger(amount) ||
    amount < 1 ||
    amount > (unit === '分' ? 1440 : 99999)
  )
    throw Error('運動の日時・種目・数量を確認してください');
  const existing = game.workouts.find((w) => w.id === id);
  if (existing) {
    if (existing.at !== at || existing.kind !== kind) throw Error('運動記録のIDが競合しています');
    return;
  }
  if (game.workouts.some((w) => w.at === at && w.kind === kind))
    throw Error('同じ日時・種目の記録があります');

  const real = claimGroveStudy(saved, scope, crypto.randomUUID(), now);
  const current = real.ecosystem;
  const destination = island ?? Math.floor(current.earnedTrees / TREES_PER_ISLAND);
  const next = rewardExerciseAnimal(
    current,
    { id, sourceId: id, scope, at, island: destination, confirmed: true },
    now,
  );
  if (next === current) return;
  real.ecosystem = next;
  const animal = next.animals.find((a) => a.id === next.events.at(-1).animalId) ?? null;
  game.workouts.push({ id, at, kind, amount, unit, animal });
}

export function restoreGrove(saved, backup, scope, now) {
  if (!backup.groveLog) return;
  const source = backup.groveLog;
  const game = (saved.groveLog ??= emptyGrove());
  if (!validGrove(source) || !validGrove(game))
    throw Error('森のバックアップ形式を確認してください');
  const records = new Map(saved.sessions.map((s) => [s.id, s]));
  let capacity = 0;
  for (const row of records.values()) {
    let longest = row.end - row.start;
    for (const prior of row.revisions || []) {
      const duration = prior.end - prior.start;
      if (Number.isSafeInteger(duration) && duration <= 86400000)
        longest = Math.max(longest, duration);
    }
    capacity += longest;
  }
  if (source.plants.length > Math.floor(capacity / TREE_MS))
    throw Error('学習時間と植樹数を確認してください');
  for (const [i, p] of source.plants.entries()) {
    const row = records.get(p.sourceId);
    if (
      !row ||
      !Number.isSafeInteger(p.at) ||
      p.at <= 0 ||
      p.at > now ||
      (p.at !== row.end && !row.revisions?.some((r) => r.end === p.at)) ||
      !names.has(p.speciesId) ||
      !candidates(Math.floor(i / TREES_PER_ISLAND), p.at).some((t) => t.id === p.speciesId)
    )
      throw Error('植樹の履歴を確認してください');
    if (i >= game.plants.length)
      game.plants.push({ sourceId: row.id, mode: row.mode, at: p.at, speciesId: p.speciesId });
  }
  // A backup carries discovery history, never spendable stock or harvest credits.
  const key = (tree) => [tree.id, tree.obtainedAt, tree.speciesId].join('/');
  const active = saved.grove?.ecosystem?.trees || [];
  const seen = new Set([...active, ...(game.archive || [])].map(key));
  const archivedSources = new Set(game.archivedSources || []);
  for (const id of [
    ...(source.archivedSources || []),
    ...(backup.groveStudyQueue || []).map((e) => e.id),
  ]) {
    if (records.has(id) && !saved.groveStudyQueue?.some((e) => e.id === id))
      archivedSources.add(id);
  }
  if (archivedSources.size) game.archivedSources = [...archivedSources];
  for (const tree of [...(source.archive || []), ...(backup.grove?.ecosystem?.trees || [])]) {
    const { id, obtainedAt, speciesId, island, status } = tree;
    if (
      typeof id !== 'string' ||
      !id.startsWith('tree:') ||
      !Number.isSafeInteger(obtainedAt) ||
      obtainedAt <= 0 ||
      obtainedAt > now ||
      !names.has(speciesId) ||
      !Number.isSafeInteger(island) ||
      island < 0 ||
      !['active', 'fused'].includes(status)
    )
      throw Error('図鑑の記録を確認してください');
    if (seen.has(key(tree))) continue;
    (game.archive ??= []).push({ id, obtainedAt, speciesId, island, status });
    seen.add(key(tree));
  }
  // Archive imported encounters for the diary. Never replay gameplay or issue animals on import.
  const known = new Set(game.workouts.map((w) => w.id));
  for (const row of source.workouts) {
    if (known.has(row.id)) continue;
    const { id, at, kind, unit, amount, animal } = row;
    if (
      typeof id !== 'string' ||
      !id ||
      !Number.isSafeInteger(at) ||
      at <= 0 ||
      at > now ||
      !EXERCISES.includes(kind) ||
      !['件', '回', '分'].includes(unit) ||
      !Number.isSafeInteger(amount) ||
      amount <= 0
    )
      throw Error('運動の履歴を確認してください');
    if (animal) {
      if (
        !Number.isSafeInteger(animal.island) ||
        animal.island < 0 ||
        !SPECIES.some(
          (s) => s.id === animal.speciesId && s.biomeId === islandBiome(animal.island).id,
        ) ||
        !Number.isInteger(animal.hp) ||
        animal.hp < 0 ||
        animal.hp > animal.maxHp
      )
        throw Error('動物の履歴を確認してください');
      animalName(row);
    }
    game.workouts.push({ id, at, kind, amount, unit, animal: animal ?? null });
    known.add(id);
  }
}

const cutoff = 4 * 3600000;
export const diaryDay = (at) => jstDate(at - cutoff);
export function dailyLog(saved) {
  const days = new Map();
  const day = (date) => {
    if (!days.has(date))
      days.set(date, {
        ms: 0,
        workouts: 0,
        plants: 0,
        fusions: 0,
        harvests: 0,
        meals: 0,
        animals: [],
        discoveries: [],
      });
    return days.get(date);
  };
  for (const [date, ms] of timeByDay(
    saved.sessions.map((s) => ({ start: s.start - cutoff, end: s.end - cutoff })),
  ))
    day(date).ms = ms;
  const seen = new Set();
  for (const plant of collection(saved.groveLog, saved.grove?.ecosystem)) {
    const row = day(diaryDay(plant.at));
    if (plant.mode === 'fusion') row.fusions++;
    else row.plants++;
    if (!seen.has(plant.speciesId)) row.discoveries.push(names.get(plant.speciesId));
    seen.add(plant.speciesId);
  }
  for (const w of saved.groveLog.workouts) {
    const row = day(diaryDay(w.at));
    row.workouts++;
    if (w.animal) row.animals.push(animalName(w));
  }
  for (const event of saved.grove?.ecosystem.events || []) {
    if (event.type === 'cook') day(diaryDay(event.at)).meals++;
    if (event.type === 'harvest') day(diaryDay(event.at)).harvests++;
  }
  return days;
}
