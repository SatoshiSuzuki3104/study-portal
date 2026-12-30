import { SPECIES, variantAppearance } from './grove-catalog.mjs';
import { TREE_SPECIES, CELESTIAL_PATTERNS } from './grove-tree-catalog.mjs';
import {
  RECIPES,
  REAL_INGREDIENTS,
  FANTASY_FLAVOURS,
  PROCESSING_RECIPES,
} from './grove-cuisine-catalog.mjs';
import { availableHarvestOrdinals } from './grove-mvp.mjs';
import {
  unlockedIslandCount,
  islandBiome,
  recipeChecklist,
  ecosystemDay,
  ecosystemHistory,
  nightConstellations,
  collectAnimalMaterial,
  cookRecipe,
  fuseCelestialTrees,
  harvestTree,
  processMaterial,
  rewardExerciseAnimal,
} from './grove-ecosystem.mjs';
import { jstDate } from './roadmap-core.mjs';

const REPO = 'https://github.com/SatoshiSuzuki3104/study-portal';
const DEV_LOG = [
  [
    '2026-12-30T10:09:53+09:00',
    '最初の学習の森：25分で木1本・25本で新しい島（PR作成）',
    '/pull/815',
  ],
  [
    '2026-12-30T10:27:15+09:00',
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
];

function node(tag, text = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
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
    TREE_SPECIES.find((row) => row.materialId === id)?.materialName ||
    SPECIES.find((row) => row.materialId === id)?.materialName ||
    id
  );
}

function timeLabel(time) {
  return new Date(time + 9 * 3_600_000).toISOString().slice(0, 19).replace('T', ' ') + ' JST';
}

function drawStars(canvas, patterns) {
  const ctx = canvas.getContext('2d');
  if (!ctx || !patterns.length) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const columns = Math.min(5, patterns.length);
  const rows = Math.ceil(patterns.length / columns);
  const width = canvas.width / columns;
  const height = canvas.height / rows;
  ctx.strokeStyle = '#a3d9ec';
  ctx.fillStyle = '#fff7c0';
  ctx.lineWidth = 2;
  for (const [index, pattern] of patterns.entries()) {
    const x0 = (index % columns) * width;
    const y0 = Math.floor(index / columns) * height;
    const points = pattern.points.map(([x, y]) => [
      x0 + 8 + (x * (width - 16)) / 100,
      y0 + 4 + (y * (height - 10)) / 100,
    ]);
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    for (const [x, y] of points) {
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
}

// The UI is intentionally independent of the host repository. All mutations go
// through the host transaction (or the explicitly isolated demo state).
export function applyGroveAction(state, action, now, id) {
  const event = { ...action.data, scope: state.scope, id, at: now, confirmed: true };
  if (action.type === 'harvest') return harvestTree(state, event, now);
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
    return RECIPES.find((row) => row.id === event.recipeId)?.name + ' 完成';
  if (event.type === 'exercise')
    return event.animalId
      ? (SPECIES.find((row) => row.id === event.speciesId)?.name || '動物') + 'と遭遇'
      : '運動記録（本日上限）';
  if (event.type === 'tree' || event.type === 'fusion')
    return (
      (TREE_SPECIES.find((row) => row.id === event.speciesId)?.name || '木') +
      (event.type === 'fusion' ? ' 合成' : ' 植樹')
    );
  if (event.type === 'islands') return '島解放 +' + event.count;
  return event.type === 'collect' ? '素材採取・HP ' + event.afterHp : event.type;
}

export function grovePanel({
  state,
  demo,
  view,
  island,
  nightPreview,
  devOpen,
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
  const label = node('h2', demo ? '試遊の森' : '学習の森・育成');
  if (demo) {
    let clicks = 0;
    label.addEventListener('click', () => {
      if (++clicks === 5) onDev();
    });
    label.tabIndex = 0;
    label.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && ++clicks === 5) onDev();
    });
  }
  wrapper.append(label);
  const modes = node('div', '', 'nx-grove-nav');
  modes.append(
    button('実際の森', () => onMode(false), !demo),
    button('試遊の森', () => onMode(true), demo),
  );
  wrapper.append(
    modes,
    node(
      'p',
      demo
        ? '体験用の島・素材・動物です。学習実績や実際の森・日記には反映されません。'
        : '確定したタイマー学習25分ごとに植樹と収穫権を付与。手動・復元履歴は報酬対象外です。',
      'muted',
    ),
  );
  if (demo) {
    wrapper.append(button('試遊をリセット', onReset));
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
    wrapper.append(
      button(state ? '確定した学習報酬を確認' : '森を開始・学習報酬を受け取る', onClaim),
    );
  if (!state) return wrapper;

  const tabs = node('div', '', 'nx-grove-nav');
  for (const [id, name] of [
    ['forest', '森・動物'],
    ['inventory', '倉庫・加工'],
    ['cuisine', '料理'],
    ['fusion', '合成・星座'],
    ['collection', '図鑑・履歴'],
  ]) {
    const item = button(name, () => onView(id));
    item.setAttribute('aria-pressed', String(view === id));
    tabs.append(item);
  }
  wrapper.append(tabs);
  const run = (type, data) => onAction({ type, data });
  const trees = state.trees.filter((tree) => tree.status === 'active');
  const animals = state.animals.filter((animal) => animal.status !== 'processed');
  const credits = availableHarvestOrdinals(state);
  island = Math.min(island, unlockedIslandCount(state) - 1);
  const biome = islandBiome(island);
  if (view === 'forest') {
    const card = section(biome.name);
    const islands = Array.from({ length: Math.min(unlockedIslandCount(state), 1000) }, (_, i) => [
      i,
      i + 1 + '｜' + islandBiome(i).name,
    ]);
    card.append(select('島を選択', islands, island, (value) => onIsland(Number(value))));
    const scene = node('div', '', 'nx-grove-scene');
    scene.dataset.biome = biome.id;
    const sky = Date.now();
    const nightTime = demo && nightPreview ? Date.parse(jstDate(sky) + 'T20:00:00+09:00') : sky;
    const patterns = nightConstellations(state, nightTime);
    if (patterns.length || (demo && nightPreview)) {
      scene.classList.add('is-night');
      const canvas = node('canvas');
      canvas.width = 480;
      canvas.height = 125;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute(
        'aria-label',
        '獲得した星空 ' + patterns.map((row) => row.name).join('、'),
      );
      scene.append(canvas);
      drawStars(canvas, patterns);
    }
    const figures = node('div', '', 'nx-grove-figures');
    const treeIcon = ['abyss', 'ocean', 'coral', 'vent'].includes(biome.id)
      ? '🪸'
      : biome.id === 'desert'
        ? '🌵'
        : biome.id === 'volcano'
          ? '🌋'
          : '🌳';
    for (const tree of trees.filter((row) => row.island === island).slice(0, 15)) {
      figures.append(node('span', tree.speciesId.includes('constellation') ? '🌟' : treeIcon));
    }
    for (const animal of animals.filter((row) => row.island === island).slice(0, 8)) {
      const species = SPECIES.find((row) => row.id === animal.speciesId);
      const figure = node(
        'span',
        species.motion === 'fly'
          ? '🐦'
          : species.motion === 'swim'
            ? '🐟'
            : species.id === 'rabbit'
              ? '🐇'
              : '🐾',
        'nx-grove-creature',
      );
      figure.title = species.name;
      figure.dataset.motion = species.motion;
      figures.append(figure);
    }
    if (!figures.children.length) figures.append(node('span', treeIcon));
    scene.append(figures);
    card.append(scene, node('p', '収穫権：' + credits.length + '回'));
    if (demo) card.append(button(nightPreview ? '昼夜自動表示' : '夜空を試す', onNight));
    for (const tree of trees.filter((row) => row.island === island)) {
      const species = TREE_SPECIES.find((row) => row.id === tree.speciesId);
      const line = node('div', '', 'nx-grove-line');
      line.append(
        node('span', species.name + ' ｜ ' + species.materialName),
        button(
          species.name + 'を収穫',
          () => run('harvest', { treeId: tree.id, ordinal: credits[0] }),
          !credits.length,
        ),
      );
      card.append(line);
    }
    wrapper.append(card);
    const fauna = section('動物');
    fauna.append(
      button(demo ? '体験用の動物を呼ぶ' : '筋トレを記録（自己申告）', () => {
        if (demo || window.confirm('実際に完了した筋トレを1件だけ記録しますか？'))
          run('exercise', { island });
      }),
    );
    if (!demo)
      fauna.append(
        node('small', '自己申告です。1日3回まで。運動の実施自体を自動確認する機能はありません。'),
      );
    for (const animal of animals.filter((row) => row.island === island)) {
      const species = SPECIES.find((row) => row.id === animal.speciesId);
      const appearance = variantAppearance(species.biomeId, animal.variantId);
      const line = node('div', '', 'nx-grove-line');
      const info = node('div');
      const name = node('strong', species.name + '・' + appearance.name);
      if (appearance.color) name.style.borderLeft = '6px solid ' + appearance.color;
      const hp = node('progress');
      hp.max = animal.maxHp;
      hp.value = animal.hp;
      hp.setAttribute('aria-label', species.name + 'のHP');
      info.append(
        name,
        node('small', 'HP ' + animal.hp + '/' + animal.maxHp + ' ／ ATK ' + animal.attack),
        hp,
      );
      line.append(
        info,
        button(
          species.name + 'の素材採取',
          () => {
            if (!species.food || window.confirm('ゲーム内の個体から素材を加工しますか？'))
              run('collect', { animalId: animal.id });
          },
          animal.status !== 'active',
        ),
      );
      fauna.append(line);
    }
    wrapper.append(fauna);
  } else if (view === 'inventory') {
    const card = section('素材倉庫');
    const entries = Object.entries(state.inventory).filter(([, quantity]) => quantity > 0);
    for (const [id, quantity] of entries)
      card.append(node('p', materialName(id) + ' × ' + quantity));
    if (!entries.length) card.append(node('p', '収穫した材料がここに入ります。'));
    const recipe = PROCESSING_RECIPES[0];
    card.append(
      node('h3', '調味料加工'),
      node('p', 'トマト3個 → ケチャップ1個'),
      button(
        'ケチャップを作る',
        () => run('process', { processingId: recipe.id }),
        (state.inventory['ingredient-tomato'] || 0) < 3,
      ),
      node('small', recipe.note),
    );
    wrapper.append(card);
  } else if (view === 'cuisine') {
    const card = section('料理を作る');
    const chosen = select(
      '作りたい料理',
      RECIPES.map((row) => [row.id, row.name]),
      'omurice',
      draw,
    );
    const details = node('div');
    card.append(chosen, details);
    function draw() {
      details.replaceChildren();
      const recipe = RECIPES.find((row) => row.id === chosen.value);
      const checklist = recipeChecklist(state, recipe.id);
      details.append(node('p', '現実の分量（2人分）／ゲーム消費数'));
      for (const row of checklist)
        details.append(
          node(
            'p',
            (row.ready ? '✅ ' : '❌ ') +
              row.name +
              ' ' +
              row.amount +
              ' ｜ ' +
              row.available +
              '/' +
              row.units,
            'nx-grove-ingredient',
          ),
        );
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
      details.append(
        flair,
        button(
          '料理を完成',
          () => run('cook', { recipeId: recipe.id, flavourId: flair.value || null }),
          checklist.some((row) => !row.ready),
        ),
      );
    }
    draw();
    for (const meal of state.meals.slice(-5).reverse()) {
      const plate = node(
        'div',
        '🍳 ' + (RECIPES.find((row) => row.id === meal.recipeId)?.name || meal.recipeId),
        'nx-grove-plate',
      );
      if (meal.fantasyFlavour) {
        plate.classList.add('has-flair');
        plate.append(node('span', ' ✨ ' + materialName(meal.fantasyFlavour.materialId)));
      }
      card.append(plate, node('small', timeLabel(meal.createdAt)));
    }
    wrapper.append(card);
  } else if (view === 'fusion') {
    const card = section('樹木の合成');
    const options = trees.map((tree) => [
      tree.id,
      TREE_SPECIES.find((row) => row.id === tree.speciesId).name + ' ｜ 島' + (tree.island + 1),
    ]);
    const preferred = trees.filter((row) => row.speciesId === 'constellation-iv');
    const left = select('合成する木1', options, preferred[0]?.id || options[0]?.[0] || '');
    const right = select('合成する木2', options, preferred[1]?.id || options[1]?.[0] || '');
    card.append(
      left,
      right,
      button(
        '2本を合成',
        () => {
          if (demo || window.confirm('2本を消費して上位樹1本に合成しますか？'))
            run('fusion', { leftId: left.value, rightId: right.value, island });
        },
        options.length < 2,
      ),
      node('small', '星の木＋流れ星の木→一等星の木。星座の木IV＋IV→Vで星座を獲得。'),
    );
    card.append(node('h3', '星空の図鑑'));
    for (const pattern of CELESTIAL_PATTERNS)
      card.append(node('p', (state.constellations[pattern.id] ? '✨ ' : '？ ') + pattern.name));
    wrapper.append(card);
  } else {
    const card = section('コレクション');
    card.append(
      node('p', '樹木 ' + Object.keys(state.treeDiscoveries).length + '/' + TREE_SPECIES.length),
      node('p', '動物・色 ' + Object.keys(state.discoveries).length + '/' + SPECIES.length * 5),
      node('p', '素材 ' + Object.keys(state.materialDiscoveries).length),
      node('p', '料理 ' + Object.keys(state.recipeDiscoveries).length + '/' + RECIPES.length),
    );
    const day = ecosystemDay(state, jstDate(Date.now() - 4 * 3_600_000));
    const summary =
      '本日の森：植樹' +
      day.treesReceived +
      '本／動物' +
      day.animalsReceived +
      '匹／素材' +
      day.materials.length +
      '件／料理' +
      day.meals.length +
      '皿／合成' +
      day.treesFused +
      '本';
    card.append(
      node('p', summary),
      button('日記用の記録をコピー', () =>
        navigator.clipboard.writeText((demo ? '試遊（実績ではない） ' : '') + summary),
      ),
    );
    card.append(node('h3', '取得・作成履歴（最新30件）'));
    for (const event of ecosystemHistory(state)
      .filter((row) => !row.id.startsWith('demo-credit:'))
      .slice(0, 30)) {
      const row = node('div', '', 'nx-grove-log');
      row.append(node('small', timeLabel(event.at)), node('span', historyName(event)));
      card.append(row);
    }
    wrapper.append(card);
  }
  return wrapper;
}
