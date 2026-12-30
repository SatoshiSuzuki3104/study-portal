// Optional extension of the account's ledger, committed in the same IDB transaction.
import { jstDate, timeByDay } from './roadmap-core.mjs';
import {
  createEcosystem,
  rewardStudyTree,
  rewardExerciseAnimal,
  TREES_PER_ISLAND,
} from './grove-ecosystem.mjs';
import { TREE_SPECIES, seasonForMonth, treeCandidates } from './grove-tree-catalog.mjs';
import { BIOMES, SPECIES, variantAppearance } from './grove-catalog.mjs';

export const TREE_MS = 25 * 60000;
export const EXERCISES = [
  'ウォーキング',
  'ランニング',
  '自転車',
  'ストレッチ',
  'スクワット',
  '腕立て伏せ',
  '腹筋',
  'その他',
];
export const seasons = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
const pools = new Map();
export function candidates(island, at) {
  const biome = BIOMES[island % BIOMES.length];
  const season = seasonForMonth(Number(jstDate(at).slice(5, 7)));
  const key = biome.id + season;
  if (!pools.has(key)) pools.set(key, treeCandidates(biome.id, season));
  return pools.get(key);
}
const attainable = new Set();
for (const biome of BIOMES)
  for (const season of Object.keys(seasons))
    for (const tree of treeCandidates(biome.id, season)) attainable.add(tree.id);
export const trees = TREE_SPECIES.filter((tree) => attainable.has(tree.id));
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
  const records = saved.sessions.filter((s) => s.end <= now && !s.review);
  const total = [...timeByDay(records).values()].reduce((a, b) => a + b, 0);
  if (total < (game.plants.length + 1) * TREE_MS) return;
  let elapsed = 0;
  for (const row of records.sort((a, b) => a.end - b.end)) {
    elapsed += row.end - row.start;
    while ((game.plants.length + 1) * TREE_MS <= elapsed) {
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

export function logExercise(
  game,
  scope,
  entry,
  now,
  island = Math.floor(game.plants.length / TREES_PER_ISLAND),
) {
  const { id, at, kind, amount, unit } = entry;
  if (
    !validGrove(game) ||
    !Number.isSafeInteger(at) ||
    at <= 0 ||
    at > now ||
    !EXERCISES.includes(kind) ||
    !['分', '回'].includes(unit) ||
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

  const context = createEcosystem(scope, 'exercise.' + at);
  context.earnedTrees = game.plants.length;
  context.events = game.workouts
    .filter((w) => w.animal && jstDate(w.at) === jstDate(at))
    .map((w) => ({ type: 'exercise', sourceId: w.id, id: w.id, at: w.at, animalId: w.animal.id }));
  const result = rewardExerciseAnimal(
    context,
    { id, sourceId: id, scope, at, island, confirmed: true },
    now,
  );
  game.workouts.push({ id, at, kind, amount, unit, animal: result.animals[0] ?? null });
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
  for (const row of source.workouts) {
    const island = row.animal?.island ?? 0;
    if (
      !Number.isSafeInteger(island) ||
      island < 0 ||
      island * TREES_PER_ISLAND > game.plants.length
    )
      throw Error('運動記録の島を確認してください');
    logExercise(game, scope, row, now, island);
  }
}

const cutoff = 4 * 3600000;
export const diaryDay = (at) => jstDate(at - cutoff);
export function dailyLog(saved) {
  const days = new Map();
  const day = (date) => {
    if (!days.has(date))
      days.set(date, { ms: 0, workouts: 0, plants: 0, animals: [], discoveries: [] });
    return days.get(date);
  };
  for (const [date, ms] of timeByDay(
    saved.sessions.map((s) => ({ start: s.start - cutoff, end: s.end - cutoff })),
  ))
    day(date).ms = ms;
  const seen = new Set();
  for (const plant of saved.groveLog.plants) {
    const row = day(diaryDay(plant.at));
    row.plants++;
    if (!seen.has(plant.speciesId)) row.discoveries.push(names.get(plant.speciesId));
    seen.add(plant.speciesId);
  }
  for (const w of saved.groveLog.workouts) {
    const row = day(diaryDay(w.at));
    row.workouts++;
    if (w.animal) row.animals.push(animalName(w));
  }
  return days;
}
