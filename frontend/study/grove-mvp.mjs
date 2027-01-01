// Host adapter: only an explicit live timer finalization may enqueue real credit.
// Demo is a totally separate state; its fixture never enters the study ledger.
import {
  createEcosystem,
  TREE_REWARD_MS,
  ensureStageLayout,
  recordIslandProgress,
  rewardStudyTree,
} from './grove-ecosystem.mjs';
import { SPECIES } from './grove-catalog.mjs';

const TREE_MS = TREE_REWARD_MS;

export function enqueueGroveStudy(ledger, sessionId) {
  const row = ledger.sessions.find((session) => session.id === sessionId);
  if (
    !row ||
    row.review ||
    !['nexus', 'external'].includes(row.mode) ||
    !Number.isSafeInteger(row.end - row.start) ||
    row.end <= row.start
  )
    return false;
  if (ledger.groveStudyQueue !== undefined && !Array.isArray(ledger.groveStudyQueue)) return false;
  const queue = (ledger.groveStudyQueue ??= []);
  if (queue.some((entry) => entry.id === row.id)) return false;
  queue.push({ id: row.id, start: row.start, end: row.end, mode: row.mode });
  return true;
}

export function claimGroveStudy(ledger, scope, seed, now) {
  const current = ledger.grove ?? {
    schema: 1,
    ms: 0,
    claimed: [],
    ecosystem: createEcosystem(scope, seed),
  };
  if (
    current.schema !== 1 ||
    current.ecosystem?.scope !== scope ||
    !Number.isSafeInteger(current.ms) ||
    current.ms < 0 ||
    !Array.isArray(current.claimed) ||
    (ledger.groveStudyQueue !== undefined && !Array.isArray(ledger.groveStudyQueue))
  )
    throw Error('森の保存形式が不明です。上書きしません');
  const next = structuredClone(current);
  next.ecosystem = ensureStageLayout(next.ecosystem, scope);
  if (
    next.ecosystem.growthClockMs !== undefined &&
    (!Number.isSafeInteger(next.ecosystem.growthClockMs) ||
      next.ecosystem.growthClockMs < 0 ||
      next.ecosystem.growthClockMs > next.ms)
  )
    throw Error('森の成長記録を確認してください。上書きしません');
  // Upgrade only a nonempty account. Do not edit legacy trees or add a
  // persistent field to a pristine account on a read-only claim.
  if (next.ms > 0) next.ecosystem.growthClockMs = next.ms;
  for (const entry of ledger.groveStudyQueue || []) {
    if (next.claimed.includes(entry.id) || entry.end > now) continue;
    const row = ledger.sessions.find((session) => session.id === entry.id);
    // A manually corrected/imported/removed source cannot generate a second reward.
    next.claimed.push(entry.id);
    if (
      !row ||
      row.review ||
      row.start !== entry.start ||
      row.end !== entry.end ||
      row.mode !== entry.mode ||
      !['nexus', 'external'].includes(row.mode) ||
      row.end <= row.start ||
      row.end - row.start > 86_400_000
    )
      continue;
    const oldCount = Math.floor(next.ms / TREE_MS);
    const total = next.ms + (row.end - row.start);
    if (!Number.isSafeInteger(total)) throw Error('確定学習時間が不正です');
    next.ms = total;
    next.ecosystem.growthClockMs = next.ms;
    const count = Math.floor(next.ms / TREE_MS);
    if (count <= oldCount) continue;
    next.ecosystem = recordIslandProgress(
      next.ecosystem,
      {
        id: 'study-progress:' + entry.id,
        scope,
        at: now,
        earnedTrees: count,
      },
      now,
    );
    for (let ordinal = oldCount + 1; ordinal <= count; ordinal++) {
      const island = Math.floor((ordinal - 1) / 25);
      next.ecosystem = rewardStudyTree(
        next.ecosystem,
        {
          id: 'study-tree:' + ordinal,
          scope,
          at: now,
          ordinal,
          island,
          confirmed: true,
        },
        now,
      );
    }
  }
  ledger.grove = next;
  return next;
}

export function availableHarvestOrdinals(state) {
  const used = new Set(
    state.events.filter((row) => row.type === 'harvest').map((row) => row.ordinal),
  );
  return state.events
    .filter((row) => row.type === 'tree' && !used.has(row.ordinal))
    .map((row) => row.ordinal);
}

// The sample garden has independently labelled synthetic source trees and credits.
// It is never exported or persisted as real study history.
export function createGroveDemo(now) {
  const state = createEcosystem('grove-demo', 'grove-demo');
  // Eight sample rooms on two floors; never treated as real study rewards.
  state.earnedTrees = 175;
  const speciesIds = [
    'pantry-rice',
    'pantry-water',
    'pantry-egg',
    'pantry-tomato',
    'pantry-oil',
    'pantry-salt',
    'star-tree',
    'constellation-iv',
    'constellation-iv',
    // Two additional food crops in the isolated meadow trial only.
    'pantry-flour',
    'pantry-carrot',
  ];
  state.trees = speciesIds.map((speciesId, index) => ({
    id: 'demo-tree:' + index,
    speciesId,
    island: 0,
    obtainedAt: now,
    status: 'active',
  }));
  state.treeDiscoveries = Object.fromEntries(speciesIds.map((id) => [id, now]));
  state.events = Array.from({ length: 20 }, (_, index) => ({
    type: 'tree',
    id: 'demo-credit:' + index,
    ordinal: index + 1,
    at: now,
    treeId: state.trees[index % state.trees.length].id,
  }));
  state.animals = [
    {
      id: 'demo-rabbit',
      speciesId: 'rabbit',
      variantId: 'gold',
      island: 0,
      hp: 22,
      maxHp: 22,
      attack: 4,
      obtainedAt: now,
      status: 'active',
    },
  ];
  state.discoveries['rabbit:gold'] = now;
  for (const speciesId of ['chicken', 'cow']) {
    const { maxHp, attack } = SPECIES.find((row) => row.id === speciesId);
    state.animals.push({
      id: 'demo-' + speciesId,
      speciesId,
      variantId: 'normal',
      island: 0,
      hp: maxHp,
      maxHp,
      attack,
      obtainedAt: now,
      status: 'active',
    });
    state.discoveries[speciesId + ':normal'] = now;
  }
  const rooms = [
    ['desert-palm', 'pantry-salt', 'pantry-oil', 'fennec', 'camel'],
    ['wave-tree', 'pantry-water', 'pantry-kombu', 'gull', 'flying-fish'],
    ['glow-tree', 'pantry-water', 'star-tree', 'anglerfish', 'glow-jelly'],
    ['lava-tree', 'pantry-chili', 'pantry-salt', 'fire-lizard', 'fire-bird'],
    ['cherry-tree', 'pantry-honey', 'pantry-apple', 'white-eye', 'sakura-deer'],
    ['bamboo-tree', 'pantry-rice', 'pantry-soy', 'panda', 'bamboo-owl'],
    ['maple', 'pantry-apple', 'pantry-honey', 'squirrel', 'deer'],
  ];
  for (const [i, room] of rooms.entries()) {
    const island = i + 1;
    for (const [j, speciesId] of room.slice(0, 3).entries()) {
      state.trees.push({
        id: 'demo-room-tree:' + island + ':' + j,
        speciesId,
        island,
        obtainedAt: now,
        status: 'active',
      });
      state.treeDiscoveries[speciesId] ??= now;
    }
    for (const [j, speciesId] of room.slice(3).entries()) {
      const species = SPECIES.find((row) => row.id === speciesId);
      state.animals.push({
        id: 'demo-room-animal:' + island + ':' + j,
        speciesId,
        variantId: 'normal',
        island,
        hp: species.maxHp,
        maxHp: species.maxHp,
        attack: species.attack,
        obtainedAt: now,
        status: 'active',
      });
      state.discoveries[speciesId + ':normal'] = now;
    }
  }
  state.events.push({ type: 'islands', id: 'demo-room-generation', at: now, first: 0, count: 8 });
  return state;
}
