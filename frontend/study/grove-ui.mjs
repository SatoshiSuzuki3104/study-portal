import { withMaterialIcon } from './grove-material-icons.mjs';
import { BIOMES, SPECIES, VARIANTS, variantAppearance } from './grove-catalog.mjs';
import { fusionResult, groveScene, landscapePreview } from './grove-scene.mjs';
import {
  explorationMap,
  harvestRoom,
  harvestableRoomTrees,
  roomTimestamp,
  ROOMS_PER_FLOOR,
} from './grove-explore.mjs';
import { TREE_SPECIES, CELESTIAL_PATTERNS, CELESTIAL_FUSIONS } from './grove-tree-catalog.mjs';
import {
  RECIPES,
  FANTASY_RECIPES,
  GAME_RECIPES,
  WORKSHOP_MEALS,
  REAL_INGREDIENTS,
  FANTASY_FLAVOURS,
  PROCESSING_RECIPES,
  PROCESSED_INGREDIENTS,
} from './grove-cuisine-catalog.mjs';
import { WORKSHOP_CANDIDATES } from './grove-workshop-data.mjs';
import { filterKitchenRecipes } from './grove-kitchen-catalog.mjs';
import { kitchenPanel } from './grove-kitchen-ui.mjs';
import { gameRecipeArtFor, renderRecipeImage, renderRecipeCredit } from './grove-recipe-art.mjs';
import { availableHarvestOrdinals } from './grove-mvp.mjs';
import {
  unlockedIslandCount,
  TREES_PER_ISLAND,
  islandBiome,
  recipeChecklist,
  ecosystemDay,
  ecosystemHistory,
  collectAnimalMaterial,
  cookRecipe,
  fuseCelestialTrees,
  harvestTree,
  processMaterial,
  rewardExerciseAnimal,
} from './grove-ecosystem.mjs';
import { dateMs, jstDate } from './roadmap-core.mjs';

const REPO = 'https://github.com/SatoshiSuzuki3104/study-portal';
const DEV_LOG = [
  [
    '2026-12-30T10:09:53+09:00',
    '最初のひびの森：25分で木1本・25本で新しい島（PR作成）',
    '/pull/815',
  ],
  [
    '2026-12-30T10:27:14+09:00',
    '最初の森をmainに統合',
    '/commit/a078f2ded92af07b50136ce703b4f1b3623ffd3d',
  ],
  [
    '2026-12-30T10:33:52+09:00',
    '30環境、動物の色違い・HP、天体樹・星座エンジン',
    '/commit/45e9b475a26adadccdcbe6c56268e1c671ac710e',
  ],
  [
    '2026-12-30T10:40:02+09:00',
    '調味料、家庭料理、素材の取得元・日時履歴',
    '/commit/d9fff0f0890f9a59cd08835f2d6a1e11ac0d9315',
  ],
  [
    '2026-12-30T12:14:37+09:00',
    '斜俯瞰の森・探索部屋・海上と深海の景観を統合',
    '/commit/49da6e49362ff8a927374c883fa73c409dc7315a',
  ],
  [
    '2026-12-30T16:13:07+09:00',
    '全30環境の遠近感・風・動物とステージ一覧を統合',
    '/commit/5bd1a4be4060e7b3fb3a941d6cdfb0e374c7f560',
  ],
];

function node(tag, text = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function atlas(state, island, night, onIsland, back) {
  const panel = node('section', '', 'nx-grove-atlas');
  const total = BIOMES.length;
  const unlocked = state ? unlockedIslandCount(state) : 0;
  const pageCount = Math.max(1, Math.ceil(unlocked / total));
  const grid = node('div', '', 'nx-grove-panorama');
  const header = node('div', '', 'nx-grove-islandbar');
  const heading = node('strong', '全ステージ ・ ' + total + '種類');
  header.append(heading, button('森に戻る', back));
  if (pageCount > 1)
    header.append(
      select(
        '周回を選択',
        Array.from({ length: pageCount }, (_, i) => [i, i + 1 + '周目']),
        Math.floor(island / total),
        (value) => paint(Number(value)),
      ),
    );
  function paint(page) {
    grid.replaceChildren();
    const groups = BIOMES.map(() => ({ trees: [], animals: 0 }));
    const offset = page * total;
    for (const tree of state?.trees || [])
      if (tree.status === 'active') groups[tree.island - offset]?.trees.push(tree);
    for (const animal of state?.animals || []) {
      const group = groups[animal.island - offset];
      if (group && animal.status !== 'processed') group.animals++;
    }
    BIOMES.forEach(({ id, name }, i) => {
      const index = offset + i,
        locked = index >= unlocked;
      const { trees, animals } = groups[i];
      const card = button('', () => onIsland(index), locked);
      if (!locked && index === island) card.setAttribute('aria-current', 'location');
      const picture = landscapePreview(id, trees, night);
      card.append(
        picture,
        node('strong', index + 1 + '　' + name),
        node(
          'small',
          locked
            ? '未解放'
            : (index === island ? '現在地 ・ ' : '') + trees.length + '本 ・ ' + animals + '匹',
        ),
      );
      grid.append(card);
    });
  }
  paint(Math.floor(island / total));
  panel.append(header, grid);
  return panel;
}

function button(label, action, disabled = false) {
  const element = node('button', label);
  element.type = 'button';
  element.disabled = disabled;
  element.addEventListener('click', action);
  return element;
}

function select(label, options, value, change) {
  const element = node('select');
  element.setAttribute('aria-label', label);
  for (const [key, name] of options) element.append(new Option(name, String(key)));
  element.value = String(value);
  if (change) element.addEventListener('change', () => change(element.value));
  return element;
}

function materialName(id) {
  return (
    REAL_INGREDIENTS.find((row) => row.id === id)?.name ||
    PROCESSED_INGREDIENTS.find((row) => row.id === id)?.name ||
    TREE_SPECIES.find((row) => row.materialId === id)?.materialName ||
    SPECIES.find((row) => row.materialId === id)?.materialName ||
    id
  );
}

function timeLabel(time) {
  return new Date(time + 9 * 3_600_000).toISOString().slice(0, 19).replace('T', ' ') + ' JST';
}

// The UI is intentionally independent of the host repository. All mutations go
// through the host transaction (or the explicitly isolated demo state).
export function applyGroveAction(state, action, now, id) {
  const event = { ...action.data, scope: state.scope, id, at: now, confirmed: true };
  if (action.type === 'harvest') return harvestTree(state, event, now);
  if (action.type === 'auto-harvest') return harvestRoom(state, event, now);
  if (action.type === 'process') return processMaterial(state, event, now);
  if (action.type === 'cook') return cookRecipe(state, event, now);
  if (action.type === 'collect') return collectAnimalMaterial(state, event, now);
  if (action.type === 'fusion') return fuseCelestialTrees(state, event, now);
  if (action.type === 'exercise')
    return rewardExerciseAnimal(state, { ...event, sourceId: id }, now);
  throw Error('操作が不明です');
}

function section(title) {
  const element = node('section', '', 'nx-grove-card');
  element.append(node('h3', title));
  return element;
}

function historyName(event) {
  if (event.type === 'harvest' || event.materialId)
    return materialName(event.materialId) + ' +' + event.quantity;
  if (event.type === 'cook')
    return GAME_RECIPES.find((row) => row.id === event.recipeId)?.name + ' 完成';
  if (event.type === 'exercise')
    return event.animalId
      ? (SPECIES.find((row) => row.id === event.speciesId)?.name || '動物') + 'と遭遇'
      : '運動記録（本日上限）';
  if (event.type === 'tree' || event.type === 'fusion')
    return (
      (TREE_SPECIES.find((row) => row.id === event.speciesId)?.name || '木') +
      (event.type === 'fusion' ? ' 合成' : ' 植樹')
    );
  if (event.type === 'islands')
    return event.count > 0 ? '島解放 +' + event.count : '学習進捗（新島なし）';
  return event.type === 'collect' ? '素材採取・HP ' + event.afterHp : event.type;
}

const rarityLabels = {
  common: '普通',
  uncommon: '珍',
  rare: '希少',
  legendary: '伝説',
  mythic: '神話',
};
const seasonLabels = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
const categoryLabels = {
  tree: '樹木',
  material: '素材',
  cuisine: '料理',
  animal: '動物',
  variant: '色違い',
  fusion: '改良樹',
  constellation: '星座',
  island: '島',
};
const biomeName = (id) => BIOMES.find((row) => row.id === id)?.name || '共通';
const treeName = (id) => TREE_SPECIES.find((row) => row.id === id)?.name || id;
const kindName = (type) =>
  ({
    tree: '植樹',
    islands: '島解放',
    exercise: '運動記録',
    harvest: '収穫',
    collect: '動物素材採取',
    process: '加工',
    cook: '料理',
    fusion: '合成',
  })[type] || type;
const recordedAt = (at) => (Number.isSafeInteger(at) && at > 0 ? at : null);

export function confirmedHistory(state) {
  const seen = new Set();
  return ecosystemHistory(state).filter((event) => {
    if (!recordedAt(event.at) || !event.id || event.id.startsWith('demo-credit:')) return false;
    const key = event.type + ':' + event.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function recordIndex(rows, key) {
  const index = new Map();
  for (const row of rows) {
    const id = key(row);
    if (!index.has(id)) index.set(id, []);
    index.get(id).push(row);
  }
  return index;
}

// Read-only projection: catalog denominators are registered types, not goals.
// A missing first timestamp remains unknown; no viewing action issues a reward.
export function collectionEntries(state) {
  const history = confirmedHistory(state);
  const treeBySpecies = recordIndex(state.trees, (tree) => tree.speciesId);
  const animalBySpecies = recordIndex(state.animals, (animal) => animal.speciesId);
  const animalsByVariant = recordIndex(state.animals, (a) => a.speciesId + ':' + a.variantId);
  const lotsByMaterial = recordIndex(state.lots, (lot) => lot.materialId);
  const mealsByRecipe = recordIndex(state.meals, (meal) => meal.recipeId);
  const fusionIds = new Map(CELESTIAL_FUSIONS.map(([a, b, result]) => [result, [a, b]]));
  const result = [];
  function add(category, row, discoveredAt, records, info, extra = {}) {
    const times = records.map((r) => recordedAt(r.obtainedAt ?? r.createdAt ?? r.at));
    const known = [recordedAt(discoveredAt), ...times].filter((at) => at !== null);
    result.push({
      category,
      id: row.id,
      name: row.name,
      discovered: known.length > 0 || extra.unlocked === true,
      firstAt: known.length ? known.reduce((a, b) => Math.min(a, b)) : null,
      biomeId: row.biomeId ?? null,
      info,
      records,
      ...extra,
    });
  }
  for (const tree of TREE_SPECIES) {
    const records = treeBySpecies.get(tree.id) || [];
    const parents = fusionIds.get(tree.id);
    const info = [
      rarityLabels[tree.rarity] || tree.rarity,
      seasonLabels[tree.season] || '通年',
      biomeName(tree.biomeId),
      parents ? '合成：' + parents.map(treeName).join(' ＋ ') : '確定学習による植樹',
    ].join(' ／ ');
    add('tree', tree, state.treeDiscoveries[tree.id], records, info);
    if (parents) add('fusion', tree, state.treeDiscoveries[tree.id], records, info);
  }
  const materials = new Map();
  function sourceMaterial(id, name, source, biomeId) {
    if (!materials.has(id)) materials.set(id, { id, name, hints: [], biomes: new Set() });
    const material = materials.get(id);
    material.hints.push(source);
    material.biomes.add(biomeId ?? null);
  }
  for (const tree of TREE_SPECIES)
    sourceMaterial(
      tree.materialId,
      materialName(tree.materialId),
      tree.name +
        'から収穫（' +
        (rarityLabels[tree.rarity] || tree.rarity) +
        '・' +
        (seasonLabels[tree.season] || '通年') +
        '）',
      tree.biomeId,
    );
  for (const species of SPECIES) {
    if (species.protected) continue;
    if (species.produceId)
      sourceMaterial(
        species.produceId,
        materialName(species.produceId),
        species.name + 'から採取（採取後は休養）',
        species.biomeId,
      );
    if (species.meatId)
      sourceMaterial(
        species.meatId,
        materialName(species.meatId),
        species.name + 'を食肉加工（同じ島に同種5匹以上）',
        species.biomeId,
      );
    sourceMaterial(
      species.materialId,
      materialName(species.materialId),
      species.name + 'から採取',
      species.biomeId,
    );
  }
  for (const recipe of PROCESSING_RECIPES)
    sourceMaterial(
      recipe.output.materialId,
      materialName(recipe.output.materialId),
      recipe.inputs.map((row) => materialName(row.materialId) + '×' + row.units).join('＋') +
        'を加工',
    );
  for (const [id, material] of materials) {
    const biomeId = material.biomes.size === 1 ? [...material.biomes][0] : null;
    add(
      'material',
      { ...material, biomeId },
      state.materialDiscoveries[id],
      lotsByMaterial.get(id) || [],
      material.hints.join(' ／ '),
      { stock: state.inventory[id] ?? 0 },
    );
  }
  for (const recipe of GAME_RECIPES)
    add(
      'cuisine',
      recipe,
      state.recipeDiscoveries[recipe.id],
      mealsByRecipe.get(recipe.id) || [],
      recipe.ingredients.map((row) => materialName(row.materialId) + '×' + row.units).join(' ＋ '),
    );
  for (const species of SPECIES) {
    const dates = VARIANTS.map((v) =>
      recordedAt(state.discoveries[species.id + ':' + v.id]),
    ).filter((at) => at !== null);
    add(
      'animal',
      species,
      dates.length ? Math.min(...dates) : null,
      animalBySpecies.get(species.id) || [],
      biomeName(species.biomeId) + ' ／ 確定運動記録',
    );
    for (const variant of VARIANTS) {
      const id = species.id + ':' + variant.id;
      add(
        'variant',
        {
          id,
          name: variantAppearance(species.biomeId, variant.id).name + 'の' + species.name,
          biomeId: species.biomeId,
        },
        state.discoveries[id],
        animalsByVariant.get(id) || [],
        biomeName(species.biomeId) + ' ／ 色抽選重み ' + variant.weight,
      );
    }
  }
  for (const pattern of CELESTIAL_PATTERNS)
    add(
      'constellation',
      pattern,
      state.constellations[pattern.id],
      history.filter((event) => event.constellationId === pattern.id),
      '星座の木 V を合成',
    );
  const unlocked = unlockedIslandCount(state);
  for (const [index, biome] of BIOMES.entries()) {
    const available = index < unlocked;
    const meta = available ? roomTimestamp(state, index) : { at: null, source: '未解放' };
    const local = result.filter((row) => row.biomeId === biome.id);
    const rates = ['tree', 'material', 'animal', 'variant'].map((category) => {
      const entries = local.filter((row) => row.category === category);
      return (
        categoryLabels[category] +
        ' ' +
        entries.filter((row) => row.discovered).length +
        '/' +
        entries.length
      );
    });
    add(
      'island',
      { ...biome, biomeId: biome.id },
      meta.at,
      [],
      '固有種：' + rates.join(' ／ ') + ' ／ ' + meta.source,
      { unlocked: available, requiredTrees: index * TREES_PER_ISLAND, islandIndex: index },
    );
  }
  return result;
}

function eventOnIsland(event, island) {
  return (
    event.island === island ||
    (event.type === 'islands' && island >= event.first && island < event.first + event.count)
  );
}

function eventMatchesEntry(event, row, index) {
  const tree = index.trees.get(event.treeId);
  const animal = index.animals.get(event.animalId);
  if (row.category === 'tree' || row.category === 'fusion')
    return (
      tree?.speciesId === row.id ||
      event.parentIds?.some((id) => index.trees.get(id)?.speciesId === row.id)
    );
  if (row.category === 'animal') return animal?.speciesId === row.id;
  if (row.category === 'variant')
    return animal && animal.speciesId + ':' + animal.variantId === row.id;
  if (row.category === 'constellation') return event.constellationId === row.id;
  if (row.category === 'cuisine') return event.recipeId === row.id;
  if (row.category === 'island') return eventOnIsland(event, row.islandIndex);
  if (row.category === 'material')
    return (
      event.materialId === row.id ||
      (event.consumed || index.meals.get(event.mealId)?.consumed || []).some(
        (item) => item.materialId === row.id,
      )
    );
  return false;
}

function eventDetails(event, index) {
  const lot = index.lots.get(event.lotId);
  const animal = index.animals.get(event.animalId);
  const tree = index.trees.get(event.treeId);
  const meal = index.meals.get(event.mealId);
  const consumed = meal?.consumed || event.consumed || lot?.parentLots || [];
  const details = [
    event.island === undefined
      ? null
      : '島 ' + (event.island + 1) + ' ' + islandBiome(event.island).name,
    event.ordinal === undefined ? null : '学習報酬 #' + event.ordinal,
    event.sourceId ? '元記録 ' + event.sourceId : null,
    event.treeId ? '木 ' + (tree ? treeName(tree.speciesId) + '・' : '') + event.treeId : null,
    event.animalId ? '動物 ' + event.animalId : null,
    animal
      ? '色 ' +
        variantAppearance(islandBiome(animal.island).id, animal.variantId).name +
        ' ／ 現在HP ' +
        animal.hp +
        '/' +
        animal.maxHp +
        ' ／ 状態 ' +
        { active: '保有中', processed: '加工済み', resting: '休養中' }[animal.status]
      : null,
    tree ? '現在状態 ' + (tree.status === 'active' ? '植栽中' : '合成済み') : null,
    event.type === 'islands' && event.count > 0
      ? '解放範囲 ' + (event.first + 1) + '〜' + (event.first + event.count)
      : null,
    event.parentIds?.length ? '親木 ' + event.parentIds.join(' ＋ ') : null,
    event.beforeHp === undefined ? null : 'HP ' + event.beforeHp + ' → ' + event.afterHp,
    event.lotId ? 'ロット ' + event.lotId : null,
    lot
      ? '取得 ' +
        lot.quantity +
        '／残 ' +
        lot.remaining +
        '／由来 ' +
        lot.sourceId +
        (lot.rarity ? '／取得時レア度 ' + (rarityLabels[lot.rarity] || lot.rarity) : '')
      : null,
    meal ? '料理個体 ' + meal.id : null,
    meal?.fantasyFlavour ? '幻想装飾 ' + materialName(meal.fantasyFlavour.materialId) : null,
    event.constellationId ? '星座 ' + event.constellationId : null,
  ];
  for (const item of consumed) {
    const origin = index.lots.get(item.lotId);
    details.push(
      '消費 ' +
        materialName(item.materialId) +
        '×' +
        item.quantity +
        ' ｜ ' +
        item.lotId +
        (origin
          ? ' ｜ ' + timeLabel(origin.at) + ' ｜ 由来 ' + origin.sourceId
          : ' ｜ 元ロット未記録'),
    );
  }
  return details.filter(Boolean);
}

function discoveryCounts(entries) {
  return Object.entries(categoryLabels).map(([key, label]) => {
    const all = entries.filter((row) => row.category === key);
    const found = all.filter((row) => row.discovered).length;
    return (
      label +
      ' ' +
      found +
      '/' +
      all.length +
      (all.length ? ' (' + Math.floor((100 * found) / all.length) + '%)' : '')
    );
  });
}

export function grovePeriod(state, date, period) {
  const end = dateMs(date);
  const start = period === 'all' ? -Infinity : end - (period === 'week' ? 6 : 0) * 86400000;
  const groups = new Map();
  for (const event of confirmedHistory(state)) {
    const day = jstDate(event.at - 4 * 3600000);
    if (end === null || dateMs(day) < start || dateMs(day) > end) continue;
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day).push(event);
  }
  const result = {
    treesReceived: 0,
    treesFused: 0,
    animalsReceived: 0,
    islandsUnlocked: 0,
    workouts: 0,
    materials: 0,
    meals: 0,
    constellations: 0,
  };
  for (const [day, events] of groups) {
    const row = ecosystemDay({ ...state, events }, day);
    for (const key of ['treesReceived', 'treesFused', 'animalsReceived', 'islandsUnlocked'])
      result[key] += row[key];
    result.workouts += events.filter((event) => event.type === 'exercise').length;
    result.materials += row.materials.reduce((sum, item) => sum + item.quantity, 0);
    result.meals += row.meals.length;
    result.constellations += row.constellations.length;
  }
  return result;
}

function collectionPanel(state, demo) {
  const card = section('コレクション');
  const entries = collectionEntries(state);
  const history = confirmedHistory(state);
  const index = {
    animals: new Map(state.animals.map((animal) => [animal.id, animal])),
    trees: new Map(state.trees.map((tree) => [tree.id, tree])),
    lots: new Map(state.lots.map((lot) => [lot.id, lot])),
    meals: new Map(state.meals.map((meal) => [meal.id, meal])),
  };
  card.append(node('p', discoveryCounts(entries).join(' ／ ')));
  const filters = node('div', '', 'nx-grove-nav');
  const catalog = select('図鑑を選択', Object.entries(categoryLabels), 'tree', drawCatalog);
  const status = select(
    '発見状態',
    [
      ['all', 'すべて'],
      ['found', '発見済み'],
      ['missing', '未発見'],
    ],
    'all',
    drawCatalog,
  );
  const search = node('input');
  search.type = 'search';
  search.placeholder = '図鑑を検索';
  search.setAttribute('aria-label', '図鑑を検索');
  search.addEventListener('input', drawCatalog);
  const habitat = select(
    '生息環境',
    [['', '全環境'], ...BIOMES.map((row) => [row.id, row.name])],
    '',
    drawCatalog,
  );
  filters.append(catalog, status, habitat, search);
  const results = node('div', '', 'nx-stock');
  let catalogPage = 0;
  function drawCatalog() {
    catalogPage = 0;
    catalogList();
  }
  function catalogList() {
    const query = search.value.trim().toLocaleLowerCase();
    const rows = entries.filter(
      (row) =>
        row.category === catalog.value &&
        (status.value === 'all' || row.discovered === (status.value === 'found')) &&
        (!habitat.value || habitat.value === row.biomeId) &&
        (!query || (row.name + ' ' + row.info).toLocaleLowerCase().includes(query)),
    );
    results.replaceChildren(
      node(
        'p',
        rows.filter((row) => row.discovered).length + '/' + rows.length + ' 発見済み（絞り込み内）',
      ),
    );
    for (const row of rows.slice(catalogPage * 20, catalogPage * 20 + 20)) {
      const detail = node('details');
      detail.style.overflowWrap = 'anywhere';
      const summary = node('summary', (row.discovered ? '✓ ' : '◼ 未発見：') + row.name);
      if (row.category === 'material' && row.discovered) withMaterialIcon(summary, row.id);
      detail.append(summary);
      detail.append(node('p', row.info));
      if (
        row.category === 'tree' ||
        row.category === 'fusion' ||
        row.category === 'animal' ||
        row.category === 'variant'
      ) {
        const active = row.records.filter((record) => record.status === 'active').length;
        detail.append(node('p', '現存（活動中）' + active + '／記録個体 ' + row.records.length));
      }
      if (row.requiredTrees !== undefined)
        detail.append(node('p', '解放条件：生涯獲得 ' + row.requiredTrees + '本'));
      if (row.discovered) {
        detail.append(
          node(
            'p',
            '初記録：' +
              (row.firstAt === null ? '日時未記録' : timeLabel(row.firstAt)) +
              ' ／ 保存記録 ' +
              row.records.length +
              '件' +
              (row.stock === undefined ? '' : ' ／ 現在庫 ' + row.stock),
          ),
        );
        // Details are paginated by the history view, never truncated from storage.
        detail.append(
          button('取得履歴を検索', () => {
            historySearch.value = '';
            selectedItem = row;
            historyIsland.value = '';
            if (row.category === 'island') historyIsland.value = String(row.islandIndex);
            historyType.value = '';
            historyDate.value = '';
            drawHistory();
            historyBox.scrollIntoView({ block: 'nearest' });
          }),
        );
      }
      results.append(detail);
    }
    results.append(
      pager(rows.length, 20, catalogPage, (page) => {
        catalogPage = page;
        catalogList();
      }),
    );
  }
  card.append(filters, results);

  const diary = section('日記用の記録（ゲーム内）');
  const date = node('input');
  date.type = 'date';
  date.value = jstDate(Date.now() - 4 * 3600000);
  date.setAttribute('aria-label', '森の日記の日付');
  const period = select(
    '日記の集計期間',
    [
      ['day', '1日'],
      ['week', '直近7日'],
      ['all', '指定日までの累計'],
    ],
    'day',
    drawDiary,
  );
  const summary = node('p');
  function drawDiary() {
    if (dateMs(date.value) === null) {
      summary.textContent = '日付を選択してください。';
      return;
    }
    const day = grovePeriod(state, date.value, period.value);
    const end = dateMs(date.value);
    const start =
      period.value === 'all' ? -Infinity : end - (period.value === 'week' ? 6 : 0) * 86400000;
    const first = entries.filter((row) => {
      if (!row.firstAt || ['fusion', 'animal', 'island'].includes(row.category)) return false;
      const day = dateMs(jstDate(row.firstAt - 4 * 3600000));
      return day >= start && day <= end;
    });
    summary.textContent =
      (demo ? '試遊（実績ではない） ' : '') +
      date.value +
      '・' +
      period.selectedOptions[0].textContent +
      '：植樹' +
      day.treesReceived +
      '本／動物' +
      day.animalsReceived +
      '匹／素材' +
      day.materials +
      '個／料理' +
      day.meals +
      '皿／合成' +
      day.treesFused +
      '本／島解放' +
      day.islandsUnlocked +
      '／星座' +
      day.constellations +
      '／運動由来イベント' +
      day.workouts +
      '件／初発見 ' +
      first.length +
      '種' +
      (first.length ? '（' + first.map((row) => row.name).join('、') + '）' : '') +
      '／現在の図鑑：' +
      discoveryCounts(entries).join(' ／ ');
  }
  date.addEventListener('change', drawDiary);
  diary.append(
    node('small', '朝4時JST・確定イベントのみ。実際の日記本文・学習時間は変更しません。'),
    date,
    period,
    summary,
    button('日記用の記録をコピー', () => navigator.clipboard.writeText(summary.textContent)),
  );
  card.append(diary);
  drawDiary();

  const historyBox = section('取得・作成履歴');
  const historySearch = node('input');
  historySearch.type = 'search';
  historySearch.placeholder = '名前・ID・取得元を検索';
  historySearch.setAttribute('aria-label', '履歴を検索');
  const historyType = select(
    '履歴種別',
    [
      ['', 'すべて'],
      ...[...new Set(history.map((event) => event.type))].map((type) => [type, kindName(type)]),
    ],
    '',
    drawHistory,
  );
  const historyIsland = select(
    '履歴の島',
    [
      ['', '全島'],
      ...[
        ...new Set(
          history.flatMap((event) =>
            event.type === 'islands' && event.count > 0
              ? Array.from({ length: event.count }, (_, i) => event.first + i)
              : Number.isInteger(event.island)
                ? [event.island]
                : [],
          ),
        ),
      ]
        .sort((a, b) => a - b)
        .map((i) => [i, '島 ' + (i + 1) + ' ' + islandBiome(i).name]),
    ],
    '',
    drawHistory,
  );
  const historyDate = node('input');
  historyDate.type = 'date';
  historyDate.setAttribute('aria-label', '履歴の日付（朝4時区切り）');
  const historyResults = node('div', '', 'nx-history');
  const selectedLabel = node('p');
  let selectedItem = null;
  let historyPage = 0;
  function drawHistory() {
    historyPage = 0;
    historyList();
  }
  function historyList() {
    const query = historySearch.value.trim().toLocaleLowerCase();
    selectedLabel.textContent = selectedItem ? '図鑑項目：' + selectedItem.name : '全図鑑項目';
    const rows = history.filter(
      (event) =>
        (!selectedItem || eventMatchesEntry(event, selectedItem, index)) &&
        (!historyType.value || event.type === historyType.value) &&
        (!historyIsland.value || eventOnIsland(event, Number(historyIsland.value))) &&
        (!historyDate.value || jstDate(event.at - 4 * 3600000) === historyDate.value) &&
        (!query ||
          [historyName(event), event.id, ...eventDetails(event, index)]
            .join(' ')
            .toLocaleLowerCase()
            .includes(query)),
    );
    historyResults.replaceChildren(node('p', rows.length + '件の確定記録'));
    for (const event of rows.slice(historyPage * 30, historyPage * 30 + 30)) {
      const row = node('details');
      row.style.overflowWrap = 'anywhere';
      row.append(
        node('summary', historyName(event)),
        node('small', timeLabel(event.at)),
        node('p', kindName(event.type) + ' ｜ イベントID ' + event.id),
      );
      for (const item of eventDetails(event, index)) row.append(node('p', item));
      historyResults.append(row);
    }
    historyResults.append(
      pager(rows.length, 30, historyPage, (page) => {
        historyPage = page;
        historyList();
      }),
    );
  }
  historySearch.addEventListener('input', drawHistory);
  historyDate.addEventListener('change', drawHistory);
  historyBox.append(
    selectedLabel,
    button('図鑑項目の指定を解除', () => {
      selectedItem = null;
      historyIsland.value = '';
      drawHistory();
    }),
    historySearch,
    historyType,
    historyIsland,
    historyDate,
    historyResults,
  );
  card.append(historyBox);
  drawCatalog();
  drawHistory();
  return card;
}

function pager(total, size, page, change) {
  const pages = Math.max(1, Math.ceil(total / size));
  const nav = node('div', '', 'nx-grove-nav');
  nav.append(
    button('前のページ', () => change(page - 1), page === 0),
    node('span', page + 1 + ' / ' + pages),
    button('次のページ', () => change(page + 1), page + 1 >= pages),
  );
  return nav;
}

export function grovePanel({
  state,
  demo,
  view,
  island,
  nightPreview,
  devOpen,
  lastEvent,
  onMode,
  onView,
  onIsland,
  onNight,
  onDev,
  onAction,
  onClaim,
  onReset,
}) {
  const wrapper = node('div', '', 'nx-grove');
  if (view === 'paper' || view === 'paper-classic') {
    const classic = view === 'paper-classic';
    const paperRoot = node('section', '', 'nx-grove-card');
    paperRoot.append(node('p', '紙庭園を読み込んでいます…'));
    const top = node('div', '', 'nx-grove-islandbar');
    top.append(
      node('h2', classic ? 'B11 ペーパークラフト・旧版' : 'B11 ペーパークラフト・新版'),
      button(classic ? '新版へ切替' : '旧版へ切替', () =>
        onView(classic ? 'paper' : 'paper-classic'),
      ),
      button('森へ戻る', () => onView('forest')),
    );
    wrapper.append(top, paperRoot);
    void import('./grove-paper-trial.mjs')
      .then(async ({ mountPaperTrial }) => {
        const art = classic
          ? undefined
          : await import('./grove-paper-premium.mjs').then(({ loadPremiumPaperArt }) =>
              loadPremiumPaperArt(),
            );
        if (paperRoot.isConnected) mountPaperTrial(paperRoot, applyGroveAction, materialName, art);
      })
      .catch(() => {
        if (paperRoot.isConnected)
          paperRoot.replaceChildren(
            node(
              'p',
              classic
                ? '紙庭園を読み込めません。オンラインで再度開いてください。'
                : '新版の紙庭園を読み込めません。オンラインで再度開くか、旧版へ切り替えてください。',
            ),
          );
      });
    return wrapper;
  }
  const label = node('h2', demo ? '試遊の森' : 'ひびの森・育成');
  if (demo) {
    let clicks = 0;
    label.addEventListener('click', () => {
      if (++clicks === 5) onDev();
    });
    label.tabIndex = 0;
    label.addEventListener('keydown', (event) => {
      if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) {
        event.preventDefault();
        if (++clicks === 5) onDev();
      }
    });
  }
  const toolbar = node('div', '', 'nx-grove-toolbar');
  toolbar.append(label);
  wrapper.append(toolbar);
  const modes = node('div', '', 'nx-grove-nav');
  modes.append(
    button('実際の森', () => onMode(false), !demo),
    button('試遊の森', () => onMode(true), demo),
  );
  toolbar.append(modes);
  toolbar.append(
    node(
      'p',
      demo
        ? '体験用の島・素材・動物です。学習実績や実際の森・日記には反映されません。'
        : '確定したタイマー学習25分ごとに植樹と収穫権を付与。手動・復元履歴は報酬対象外です。',
      'muted',
    ),
  );
  if (demo) {
    toolbar.append(button('試遊をリセット', onReset));
    if (devOpen) {
      const chronicle = section('開発記念館');
      for (const [at, title, path] of DEV_LOG) {
        const row = node('div', '', 'nx-grove-log');
        const anchor = node('a', title);
        anchor.href = REPO + path;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        row.append(node('small', timeLabel(Date.parse(at))), anchor);
        chronicle.append(row);
      }
      const commits = node('a', '現在までの開発コミット一覧（PR #819）');
      commits.href = REPO + '/pull/819/commits';
      commits.target = '_blank';
      commits.rel = 'noopener noreferrer';
      chronicle.append(
        node('p', '試遊MVPのサンプル。最初の森はPR #815の履歴で確認できます。'),
        commits,
      );
      wrapper.append(chronicle);
    }
  } else
    toolbar.append(
      button(state ? '確定した学習報酬を確認' : '森を開始・学習報酬を受け取る', onClaim),
    );
  toolbar.append(button('B11 ペーパークラフト（試遊）', () => onView('paper')));
  if (!state) toolbar.append(button('全ステージを一望', () => onView('atlas')));
  if (view === 'atlas') {
    wrapper.append(
      atlas(state, state ? island : 0, demo && nightPreview, onIsland, () => onView('forest')),
    );
    return wrapper;
  }
  if (!state) {
    wrapper.append(
      groveScene({
        trees: [],
        animals: [],
        biome: islandBiome(0),
        patterns: [],
        nightPreview: false,
        credits: [],
        inventory: {},
        demo,
        run: () => {},
      }),
    );
    return wrapper;
  }

  const tabs = node('div', '', 'nx-grove-nav nx-grove-tabs');
  if (view !== 'forest') wrapper.classList.add('nx-workshop');
  for (const [id, name] of [
    ['forest', '森・動物'],
    ['inventory', '倉庫・加工'],
    ['cuisine', '森の料理'],
    ['kitchen', 'おうちレシピ'],
    ['fantasy-cuisine', '幻想料理'],
    ['fusion', '合成・星座'],
    ['collection', '図鑑・履歴'],
  ]) {
    const item = button(name, () => onView(id));
    item.setAttribute('aria-pressed', String(view === id));
    tabs.append(item);
  }
  wrapper.append(tabs);
  const run = (type, data) => onAction({ type, data });
  if (view === 'kitchen') {
    wrapper.append(kitchenPanel({ state, demo, run, onView, node, button }));
    return wrapper;
  }
  const trees = state.trees.filter((tree) => tree.status === 'active');
  const animals = state.animals.filter((animal) => animal.status !== 'processed');
  const credits = availableHarvestOrdinals(state);
  island = Math.min(island, unlockedIslandCount(state) - 1);
  const biome = islandBiome(island);
  if (view === 'forest') {
    const bar = node('div', '', 'nx-grove-islandbar');
    const islands = Array.from({ length: Math.min(unlockedIslandCount(state), 1000) }, (_, i) => [
      i,
      i + 1 + '｜' + islandBiome(i).name,
    ]);
    bar.append(select('島を選択', islands, island, (value) => onIsland(Number(value))));
    const floors = Math.ceil(islands.length / ROOMS_PER_FLOOR);
    if (floors > 1)
      bar.append(
        select(
          '探索階を選択',
          Array.from({ length: floors }, (_, i) => [i, '探索 地下' + (i + 1) + '階']),
          Math.floor(island / ROOMS_PER_FLOOR),
          (value) => onIsland(Number(value) * ROOMS_PER_FLOOR),
        ),
      );

    bar.append(button('全ステージを一望', () => onView('atlas')));
    if (demo) bar.append(button(nightPreview ? '昼夜自動表示' : '夜空を試す', onNight));
    bar.append(
      button(demo ? '体験用の動物を呼ぶ' : '筋トレを記録（自己申告）', () => {
        if (demo || window.confirm('実際に完了した筋トレを1件だけ記録しますか？'))
          run('exercise', { island });
      }),
    );
    const autoCount = Math.min(
      credits.length,
      harvestableRoomTrees(state, island, Date.now()).length,
    );
    bar.append(
      button(
        '自動採取（' + autoCount + '本）',
        () => run('auto-harvest', { island }),
        autoCount === 0,
      ),
    );
    wrapper.append(bar);
    wrapper.append(
      groveScene({
        trees: trees.filter((row) => row.island === island),
        animals: animals.filter((row) => row.island === island),
        biome,
        patterns: CELESTIAL_PATTERNS.filter((p) => Object.hasOwn(state.constellations, p.id)),
        nightPreview: demo && nightPreview,
        credits,
        inventory: state.inventory,
        growthClockMs: state.growthClockMs,
        regrowingIds: new Set(
          state.events
            .filter((event) => event.type === 'harvest' && event.growthStartMs !== undefined)
            .map((event) => event.treeId),
        ),
        demo,
        run,
        lastEvent,
        map: explorationMap(state, island, onIsland),
      }),
    );
    const pocket = node('div', '', 'nx-grove-pocket');
    pocket.append(node('strong', '最近の素材'));
    for (const [id, quantity] of Object.entries(state.inventory)
      .filter(([, q]) => q > 0)
      .slice(-8)) {
      pocket.append(node('span', materialName(id) + ' × ' + quantity));
    }
    if (!Object.values(state.inventory).some((q) => q > 0))
      pocket.append(node('small', '木から収穫した素材がここに入ります。'));
    pocket.append(button('倉庫を開く', () => onView('inventory')));
    wrapper.append(pocket);
  } else if (view === 'inventory') {
    const card = section('素材倉庫');
    const entries = Object.entries(state.inventory).filter(([, quantity]) => quantity > 0);
    const stock = node('div', '', 'nx-stock');
    card.append(stock);
    for (const [id, quantity] of entries)
      stock.append(withMaterialIcon(node('p', materialName(id) + ' × ' + quantity), id));
    if (!entries.length) card.append(node('p', '収穫した材料がここに入ります。'));
    const aliases = new Map();
    for (const [, , original, raw, , , recipeId] of WORKSHOP_CANDIDATES) {
      const names = aliases.get(recipeId) || [];
      names.push(original, raw);
      aliases.set(recipeId, names);
    }
    const choices = PROCESSING_RECIPES.map((recipe) => {
      const inputs = recipe.inputs.map((input) => {
        const available = state.inventory[input.materialId] || 0;
        return { ...input, available, missing: Math.max(0, input.units - available) };
      });
      return {
        recipe,
        inputs,
        ready: inputs.every((input) => !input.missing),
        discovered: Object.hasOwn(state.materialDiscoveries, recipe.output.materialId),
      };
    });
    const readyCount = choices.filter((item) => item.ready).length;
    const outputs = new Set(choices.map(({ recipe }) => recipe.output.materialId));
    const discoveredCount = [...outputs].filter((id) =>
      Object.hasOwn(state.materialDiscoveries, id),
    ).length;
    const processing = section('加工工房');
    processing.classList.add('nx-processing');
    const summary = node('div', '', 'nx-processing-summary');
    for (const [value, label] of [
      [choices.length + '種', '加工レシピ'],
      [readyCount + '種', '今すぐ加工可能'],
      [discoveredCount + ' / ' + outputs.size, '完成品の発見'],
    ]) {
      const stat = node('div');
      stat.append(node('strong', value), node('small', label));
      summary.append(stat);
    }
    processing.append(summary);
    const menu = node('div', '', 'nx-menu nx-processing-menu');
    const details = node('div', '', 'nx-processing-detail');
    const category = select(
      '加工カテゴリ',
      [
        ['', 'すべてのカテゴリ'],
        ...[...new Set(PROCESSING_RECIPES.map((recipe) => recipe.category))].map((name) => [
          name,
          name,
        ]),
      ],
      '',
      filterRecipes,
    );
    const availability = select(
      '加工可能条件',
      [
        ['', 'すべてのレシピ'],
        ['ready', '今すぐ加工可能'],
        ['undiscovered', '未発見の完成品'],
        ['discovered', '発見済みの完成品'],
      ],
      '',
      filterRecipes,
    );
    const search = node('input');
    search.type = 'search';
    search.placeholder = '素材・加工品を検索';
    search.setAttribute('aria-label', '素材・加工品を検索');
    search.addEventListener('input', filterRecipes);
    const results = node('strong');
    results.setAttribute('role', 'status');
    const cookedMaterial =
      lastEvent?.type === 'cook' &&
      WORKSHOP_MEALS.find((meal) => meal.id === lastEvent.recipeId)?.workshopMaterialId;
    const preferred =
      lastEvent?.type === 'process'
        ? lastEvent.processingId
        : (cookedMaterial &&
            choices.find(({ recipe }) => recipe.output.materialId === cookedMaterial)?.recipe.id) ||
          choices[0].recipe.id;
    const chosen = select('加工レシピを選択', [], '', draw);
    const shelf = node('div', '', 'nx-processing-shelf');
    shelf.setAttribute('role', 'group');
    shelf.setAttribute('aria-label', '加工品一覧');
    const cards = new Map();
    const pageSize = 40;
    let page = 0;
    let matches = [];
    const paging = node('div', '', 'nx-processing-pagination');
    const previousPage = button('前の40件', () => {
      page--;
      paintShelf();
    });
    const nextPage = button('次の40件', () => {
      page++;
      paintShelf();
    });
    const pageStatus = node('small');
    paging.append(previousPage, pageStatus, nextPage);
    const clear = button('絞り込み解除', () => {
      clearFilters();
      filterRecipes();
    });
    menu.append(category, availability, search, clear, results, chosen, paging, shelf);
    processing.append(menu, details);

    function clearFilters() {
      category.value = '';
      availability.value = '';
      search.value = '';
    }

    function filterRecipes() {
      const query = search.value.trim().toLowerCase();
      matches = choices.filter(({ recipe, ready, discovered }) => {
        const names = [
          recipe.name,
          recipe.category,
          recipe.description,
          ...(aliases.get(recipe.id) || []),
          ...recipe.inputs.map((input) => materialName(input.materialId)),
        ];
        return (
          (!category.value || recipe.category === category.value) &&
          (availability.value !== 'ready' || ready) &&
          (availability.value !== 'undiscovered' || !discovered) &&
          (availability.value !== 'discovered' || discovered) &&
          (!query || names.some((name) => name.toLowerCase().includes(query)))
        );
      });
      const previous = chosen.value || preferred;
      chosen.replaceChildren(
        ...matches.map(
          ({ recipe, ready }) =>
            new Option((ready ? '✓ 加工可能' : '材料不足') + ' ｜ ' + recipe.name, recipe.id),
        ),
      );
      chosen.disabled = !matches.length;
      chosen.value = matches.some(({ recipe }) => recipe.id === previous)
        ? previous
        : matches.find((item) => item.ready)?.recipe.id || matches[0]?.recipe.id || '';
      results.textContent = matches.length + '件表示';
      page = Math.max(
        0,
        Math.floor(matches.findIndex(({ recipe }) => recipe.id === chosen.value) / pageSize),
      );
      paintShelf();
      draw();
    }

    function paintShelf() {
      const start = page * pageSize;
      previousPage.disabled = page === 0;
      nextPage.disabled = start + pageSize >= matches.length;
      pageStatus.textContent = matches.length
        ? start + 1 + '–' + Math.min(start + pageSize, matches.length) + ' / ' + matches.length
        : '0件';
      cards.clear();
      shelf.replaceChildren(
        ...matches.slice(start, start + pageSize).map(({ recipe, ready, discovered, inputs }) => {
          const item = button('', () => jumpRecipe(recipe.id));
          item.className = 'nx-processing-item';
          item.setAttribute('aria-label', recipe.name + 'の加工詳細');
          const title = node('span', recipe.name);
          const available = inputs.filter((input) => !input.missing).length;
          item.append(
            withMaterialIcon(node('span', '', 'nx-processing-art'), recipe.output.materialId),
            title,
            node(
              'small',
              ready ? '作れる' : '材料 ' + available + '/' + inputs.length,
              ready ? 'nx-ready' : 'nx-short',
            ),
            node('small', discovered ? '発見済み' : '未発見'),
          );
          cards.set(recipe.id, item);
          return item;
        }),
      );
      for (const [id, item] of cards)
        item.setAttribute('aria-pressed', String(id === chosen.value));
    }

    function jumpRecipe(recipeId) {
      if (!matches.some(({ recipe }) => recipe.id === recipeId)) {
        clearFilters();
        filterRecipes();
      }
      chosen.value = recipeId;
      draw();
      details.querySelector('h3')?.focus({ preventScroll: true });
      details.scrollIntoView({ block: 'nearest' });
    }

    function appendRelated(title, recipes) {
      if (!recipes.length) return;
      const related = node('div', '', 'nx-processing-related');
      related.append(node('strong', title));
      for (const candidate of recipes) {
        related.append(
          withMaterialIcon(
            button(candidate.name + 'へ移動', () => jumpRecipe(candidate.id)),
            candidate.output.materialId,
          ),
        );
      }
      details.append(related);
    }

    function draw() {
      const index = matches.findIndex(({ recipe }) => recipe.id === chosen.value);
      if (index >= 0 && Math.floor(index / pageSize) !== page) {
        page = Math.floor(index / pageSize);
        paintShelf();
      }
      for (const [id, item] of cards)
        item.setAttribute('aria-pressed', String(id === chosen.value));
      const selected = choices.find(({ recipe }) => recipe.id === chosen.value);
      if (!selected) {
        details.replaceChildren(node('p', '該当する加工レシピがありません。'));
        return;
      }
      const { recipe, inputs, ready, discovered } = selected;
      const output = recipe.output;
      const ingredients = node('div', '', 'nx-stock');
      const hero = node('div', '', 'nx-processing-hero');
      const heading = node('h3', recipe.name);
      heading.tabIndex = -1;
      const intro = node('div');
      intro.append(
        node('small', recipe.category + ' ｜ ' + (discovered ? '発見済み' : '未発見')),
        heading,
        node('p', recipe.description),
      );
      hero.append(
        withMaterialIcon(node('div', '', 'nx-processing-hero-art'), output.materialId),
        intro,
      );
      details.replaceChildren(
        hero,
        node('strong', ready ? '✓ 加工可能' : '材料不足', ready ? 'nx-ready' : 'nx-short'),
        node('p', '材料 ｜ 所持数 / 必要数'),
        ingredients,
      );
      for (const input of inputs)
        ingredients.append(
          withMaterialIcon(
            node(
              'p',
              materialName(input.materialId) +
                ' ' +
                input.available +
                ' / ' +
                input.units +
                (input.missing ? '（あと' + input.missing + '個）' : ''),
              input.missing ? 'nx-short' : 'nx-ready',
            ),
            input.materialId,
          ),
        );
      details.append(
        withMaterialIcon(
          node('p', '完成：' + materialName(output.materialId) + ' × ' + output.units),
          output.materialId,
        ),
        node('small', '完成品の現在庫：' + (state.inventory[output.materialId] || 0) + '個'),
        withMaterialIcon(
          button(recipe.name + 'を作る', () => run('process', { processingId: recipe.id }), !ready),
          output.materialId,
        ),
        node('small', recipe.note),
      );
      appendRelated(
        '不足素材を加工する',
        PROCESSING_RECIPES.filter((candidate) =>
          inputs.some((input) => input.missing && input.materialId === candidate.output.materialId),
        ),
      );
      appendRelated(
        'さらに加工',
        PROCESSING_RECIPES.filter((candidate) =>
          candidate.inputs.some((input) => input.materialId === output.materialId),
        ),
      );
      const dishes = GAME_RECIPES.filter(
        (dish) =>
          !dish.workshopMaterialId &&
          dish.ingredients.some((ingredient) => ingredient.materialId === output.materialId),
      );
      if (dishes.length)
        details.append(
          node('p', '森の料理で使う：' + dishes.map((dish) => dish.name).join('、')),
          button('森の料理を開く', () => onView('cuisine')),
        );
      const kitchenDishes = filterKitchenRecipes({ ingredient: output.materialId });
      if (kitchenDishes.length)
        details.append(
          node('p', 'おうちレシピの対応食材：' + kitchenDishes.map((dish) => dish.name).join('、')),
          button('おうちレシピを開く', () => onView('kitchen')),
        );
      const meal = WORKSHOP_MEALS.find((dish) => dish.workshopMaterialId === output.materialId);
      if (meal) {
        const checklist = recipeChecklist(state, meal.id);
        const mealMaterials = node('div', '', 'nx-stock');
        for (const input of checklist) {
          mealMaterials.append(
            withMaterialIcon(
              node(
                'p',
                materialName(input.materialId) + ' ' + input.available + ' / ' + input.units,
                input.ready ? 'nx-ready' : 'nx-short',
              ),
              input.materialId,
            ),
          );
        }
        const card = node('div', '', 'nx-processing-related');
        card.append(
          node('strong', '工房の創作料理（ゲーム内）'),
          node('p', meal.name),
          mealMaterials,
          node('small', 'ゲーム内の完成料理です。現実の調理法ではありません。'),
          button(
            '創作料理を完成',
            () => run('cook', { recipeId: meal.id }),
            checklist.some((input) => !input.ready),
          ),
        );
        details.append(card);
      }
    }

    filterRecipes();
    wrapper.append(processing, card);
  } else if (view === 'cuisine' || view === 'fantasy-cuisine') {
    const fantasy = view === 'fantasy-cuisine';
    const card = section(fantasy ? '幻想料理' : '森の食材で料理を作る');
    if (fantasy)
      card.append(node('p', 'ゲーム内だけの架空料理です。現実の食材・調理とは無関係です。'));
    const recipes = fantasy
      ? FANTASY_RECIPES
      : RECIPES.filter((recipe) => gameRecipeArtFor(recipe.id)?.generated);
    const choices = recipes.map((recipe) => {
      const checklist = recipeChecklist(state, recipe.id);
      const missing = checklist.filter((row) => !row.ready).length;
      return { recipe, checklist, missing };
    });
    const menu = node('div', '', 'nx-menu');
    const chosen = select('作りたい料理', [], '', draw);
    const details = node('div');
    const ingredients = new Set(recipes.flatMap((r) => r.ingredients.map((i) => i.materialId)));
    const filter = select(
      '食材から料理を探す',
      [
        ['', 'すべての食材'],
        ...(fantasy
          ? FANTASY_FLAVOURS.filter((row) => ingredients.has(row.materialId)).map((row) => [
              row.materialId,
              row.name,
            ])
          : REAL_INGREDIENTS.filter((row) => ingredients.has(row.id)).map((row) => [
              row.id,
              row.name,
            ])),
      ],
      '',
      filterMenu,
    );
    card.append(menu, details);
    function filterMenu(materialId) {
      const matches = choices.filter(
        ({ recipe }) => !materialId || recipe.ingredients.some((i) => i.materialId === materialId),
      );
      const available = matches.filter((item) => !item.missing);
      chosen.replaceChildren(
        ...matches.map(
          ({ recipe, missing }) =>
            new Option(
              (missing ? '材料不足 ' + missing + '種' : '✓ 作成可能') + ' ｜ ' + recipe.name,
              recipe.id,
            ),
        ),
      );
      chosen.value = available[0]?.recipe.id || matches[0].recipe.id;
      menu.replaceChildren(
        node('small', '食材から料理を探す'),
        filter,
        node('strong', '今作れる料理　' + available.length + ' / ' + matches.length),
        chosen,
      );
      for (const { recipe } of available) {
        menu.append(
          button(recipe.name, () => {
            chosen.value = recipe.id;
            draw();
          }),
        );
      }
      draw();
    }
    function draw() {
      const { recipe, checklist, missing } = choices.find(
        (item) => item.recipe.id === chosen.value,
      );
      for (const item of menu.querySelectorAll('button'))
        item.setAttribute('aria-pressed', String(item.textContent === recipe.name));
      const ingredients = node('div', '', 'nx-stock');
      details.replaceChildren(
        node('h3', recipe.name),
        node(
          'strong',
          missing ? '材料不足　あと' + missing + '種' : '✓ 作成可能',
          missing ? 'nx-short' : 'nx-ready',
        ),
        node(
          'p',
          fantasy
            ? '幻想素材（ゲーム内）　／　所持数・必要数'
            : '材料（2人分）　／　所持数・必要数',
        ),
        ingredients,
      );
      const recipeArt = gameRecipeArtFor(recipe.id);
      const art = renderRecipeImage(recipeArt, recipe.name);
      if (art) {
        art.classList.add('nx-recipe-preview');
        const credit = renderRecipeCredit(recipeArt);
        details.querySelector('h3').after(art, ...(credit ? [credit] : []));
      }
      details
        .querySelector('h3')
        .after(
          node(
            'p',
            recipe.category +
              ' ・ ' +
              (state.recipeDiscoveries[recipe.id] ? '発見済み' : '未発見') +
              ' ・ 調理 ' +
              state.meals.filter((m) => m.recipeId === recipe.id).length +
              '回',
          ),
        );
      for (const row of checklist) {
        const tile = node('div', '', 'nx-grove-ingredient');
        tile.append(
          withMaterialIcon(node('span', row.name + '　' + row.amount), row.materialId),
          node(
            'strong',
            (row.ready ? '✓ ' : '不足 ') + row.available + ' / ' + row.units,
            row.ready ? 'nx-ready' : 'nx-short',
          ),
        );
        ingredients.append(tile);
      }
      const steps = node('ol');
      for (const step of recipe.steps) steps.append(node('li', step));
      details.append(steps);
      const flair = select(
        '幻想の隠し味・装飾（ゲーム内）',
        [
          ['', 'なし'],
          ...FANTASY_FLAVOURS.filter((row) => state.inventory[row.materialId] > 0).map((row) => [
            row.materialId,
            row.name,
          ]),
        ],
        '',
      );
      if (!fantasy) details.append(node('small', '幻想の隠し味・装飾（任意）'), flair);
      details.append(
        button(
          '料理を完成',
          () =>
            run('cook', { recipeId: recipe.id, flavourId: fantasy ? null : flair.value || null }),
          missing > 0,
        ),
      );
    }
    filterMenu('');
    const menuIds = new Set(
      [...recipes, ...(!fantasy ? WORKSHOP_MEALS : [])].map((recipe) => recipe.id),
    );
    for (const meal of state.meals
      .filter((row) => menuIds.has(row.recipeId))
      .slice(-5)
      .reverse()) {
      const plate = node(
        'div',
        '🍳 ' + (GAME_RECIPES.find((row) => row.id === meal.recipeId)?.name || meal.recipeId),
        'nx-grove-plate',
      );
      if (meal.fantasyFlavour) {
        plate.classList.add('has-flair');
        plate.append(node('span', ' ✨ ' + materialName(meal.fantasyFlavour.materialId)));
      }
      card.append(plate, node('small', timeLabel(meal.createdAt)));
    }
    wrapper.append(card);
    if (!fantasy) {
      card.append(
        node('small', '加工品から創作料理を完成するには倉庫・加工へ。'),
        button('加工工房を開く', () => onView('inventory')),
      );
    }
    if (!fantasy)
      wrapper.append(kitchenPanel({ state, demo, run, onView, node, button, generated: true }));
  } else if (view === 'fusion') {
    const card = section('樹木の合成');
    const options = trees.map((tree) => [
      tree.id,
      TREE_SPECIES.find((row) => row.id === tree.speciesId).name + ' ｜ 島' + (tree.island + 1),
    ]);
    const preferred = trees.filter((row) => row.speciesId === 'constellation-iv');
    const left = select('合成する木1', options, preferred[0]?.id || options[0]?.[0] || '');
    const right = select('合成する木2', options, preferred[1]?.id || options[1]?.[0] || '');
    const preview = node('strong');
    preview.setAttribute('role', 'status');
    const combine = button('2本を合成', () => {
      if (demo || window.confirm(preview.textContent + '。この2本を消費しますか？'))
        run('fusion', { leftId: left.value, rightId: right.value, island });
    });
    function updateFusion() {
      const parents = [left, right].map((field) => trees.find((tree) => tree.id === field.value));
      const [first, second] = parents;
      const result =
        first && second && first !== second && fusionResult(first, second, state.growthClockMs);
      const full =
        trees.filter((tree) => tree.island === island && !parents.includes(tree)).length >=
        TREES_PER_ISLAND;
      combine.disabled = !result || full;
      preview.className = combine.disabled ? 'nx-short' : 'nx-ready';
      preview.textContent =
        trees.length < 2
          ? '木が2本必要です'
          : first === second
            ? '異なる木を2本選んでください'
            : !result
              ? 'この組み合わせは合成できません'
              : full
                ? '合成先の島が満員です'
                : '✓ 合成可能　' +
                  left.selectedOptions[0].text +
                  ' ＋ ' +
                  right.selectedOptions[0].text +
                  ' → ' +
                  result.name +
                  '（島' +
                  (island + 1) +
                  '）';
    }
    for (const field of [left, right]) field.addEventListener('change', updateFusion);
    updateFusion();
    const recipes = node('details');
    recipes.append(node('summary', '品種改良の組み合わせ（' + CELESTIAL_FUSIONS.length + '種）'));
    const names = new Map(TREE_SPECIES.map((t) => [t.id, t.name]));
    for (const [a, b, result] of CELESTIAL_FUSIONS)
      recipes.append(
        node(
          'p',
          names.get(a) +
            ' ＋ ' +
            names.get(b) +
            ' → ' +
            names.get(result) +
            (state.treeDiscoveries[result] ? '（発見済み）' : '（未発見）'),
        ),
      );
    const pair = node('div', '', 'nx-pair');
    pair.append(left, node('span', '＋'), right);
    card.append(
      pair,
      preview,
      combine,
      recipes,
      node('small', '星の木＋流れ星の木→一等星の木。星座の木IV＋IV→Vで星座を獲得。'),
    );
    const sky = node('div', '', 'nx-stock nx-stars');
    const found = CELESTIAL_PATTERNS.filter((pattern) => state.constellations[pattern.id]).length;
    card.append(node('h3', '星空の図鑑　' + found + ' / ' + CELESTIAL_PATTERNS.length), sky);
    for (const pattern of CELESTIAL_PATTERNS)
      sky.append(
        node(
          'p',
          (state.constellations[pattern.id] ? '✨ ' : '☆ ') + pattern.name,
          state.constellations[pattern.id] ? 'nx-ready' : 'muted',
        ),
      );
    wrapper.append(card);
  } else {
    wrapper.append(collectionPanel(state, demo));
  }
  return wrapper;
}

export function cookAtHome(saved, scope, now) {
  const state = saved.grove?.ecosystem;
  const id = 'home-cook:' + jstDate(now);
  if (
    saved.homeAutoCook !== true ||
    saved.active ||
    scope === 'grove-demo' ||
    !state ||
    state.scope !== scope ||
    state.events.some((event) => event.at > now || event.id === id)
  )
    return;
  const recipe = GAME_RECIPES.find(
    (item) =>
      !item.workshopMaterialId &&
      item.ingredients.every((row) => state.inventory[row.materialId] >= row.units),
  );
  if (!recipe) return;
  saved.grove.ecosystem = cookRecipe(
    state,
    { scope, id, at: now, recipeId: recipe.id, confirmed: true },
    now,
  );
}

export function homeGroveReport(events) {
  const report = node('dialog');
  report.setAttribute('aria-label', 'ひびの森の自動処理結果');
  report.style.cssText =
    'box-sizing:border-box;width:min(92vw,420px);max-height:80dvh;overflow:auto;border:0;border-radius:20px;padding:24px;background:var(--card,#fff);color:var(--text,#173b34);box-shadow:0 16px 64px #102d3655';
  const heading = node('h2', '🌳 ひびの森からのお届け');
  heading.tabIndex = -1;
  heading.autofocus = true;
  heading.style.outline = 'none';
  report.append(heading);
  const totals = new Map();
  for (const event of events)
    if (event.type === 'harvest')
      totals.set(event.materialId, (totals.get(event.materialId) ?? 0) + event.quantity);
  for (const [id, amount] of totals) {
    const row = withMaterialIcon(
      node('p', materialName(id) + 'を' + amount + '個獲得しました。'),
      id,
    );
    row.style.cssText = 'display:flex;align-items:center;gap:12px';
    if (row.firstElementChild) {
      const icon = row.firstElementChild.style;
      icon.cssText += ';display:inline-block;width:56px;height:56px;flex:none';
      icon.backgroundSize ||= '700% 400%';
    }
    report.append(row);
  }
  const meal = events.find((event) => event.type === 'cook');
  if (meal) {
    const recipe = GAME_RECIPES.find((item) => item.id === meal.recipeId);
    const art = gameRecipeArtFor(recipe.id);
    const picture = renderRecipeImage(art, recipe.name);
    report.append(node('h3', recipe.name + 'を作りました。'));
    if (picture) {
      picture.style.cssText = 'display:block;width:100%;max-width:280px;margin:auto';
      const tile = picture.firstElementChild;
      tile.style.cssText += ';display:block;width:100%;aspect-ratio:1;object-fit:cover';
      if (art.generated && !art.standalone) tile.style.backgroundSize = '400% 400%';
      report.append(picture);
      if (!art.generated) report.append(renderRecipeCredit(art));
    }
    const used = recipe.ingredients.map((row) => materialName(row.materialId) + ' × ' + row.units);
    report.append(node('p', '使った材料　' + used.join('、')));
  }
  const closeButton = button('閉じる', () => report.close());
  closeButton.className = 'primary';
  report.append(closeButton);
  report.addEventListener('close', () => report.remove(), { once: true });
  return report;
}
