// B11 is intentionally a separate, ephemeral trial. Real study credits and
// the locked persisted B11 stage are never read or modified here.
import { SPECIES } from './grove-catalog.mjs';
import { TREE_SPECIES } from './grove-tree-catalog.mjs';
import { createEcosystem, groveStageId, islandBiome, rewardStudyTree } from './grove-ecosystem.mjs';
import { availableHarvestOrdinals } from './grove-mvp.mjs';
import { plantingSite } from './grove-planting.mjs';
import { groveScene } from './grove-scene.mjs';
import { PAPER_PLOTS, animatePaper, drawPaperTree, paperVisitor } from './grove-paper-art.mjs';

const SCOPE = 'grove-paper-demo';
const ISLAND = 5; // Existing cherry biome; numeric reducer routing is trial-only.
const STAGE_ID = groveStageId('b11', 'cherry');
const SEEDLINGS = 12;
const treeById = new Map(TREE_SPECIES.map((row) => [row.id, row]));

export function createPaperTrial(now) {
  const state = createEcosystem(SCOPE, 'paper-demo-spring');
  // Synthetic lifetime unlock and seedlings, never real reward events.
  state.earnedTrees = 150;
  const positions = {};
  const starters = [
    [0, 'cherry-tree'],
    [1, 'cherry-tree'],
    [2, 'cherry-tree'],
    [4, 'cherry-tree'],
    [5, 'pantry-apple'],
    [8, 'cherry-tree'],
  ];
  for (const [index, [plot, speciesId]] of starters.entries()) {
    const id = 'paper-demo-tree:' + index;
    const species = treeById.get(speciesId);
    state.trees.push({ id, speciesId, island: ISLAND, obtainedAt: now, status: 'active' });
    state.treeDiscoveries[speciesId] = now;
    state.events.push({
      type: 'tree',
      id: 'paper-demo-credit:' + (index + 1),
      ordinal: index + 1,
      at: now,
      island: ISLAND,
      treeId: id,
      speciesId: species.id,
    });
    positions[id] = plot;
  }
  for (const speciesId of ['white-eye', 'sakura-deer', 'petal-butterfly']) {
    const species = SPECIES.find((row) => row.id === speciesId);
    state.animals.push({
      id: 'paper-demo-animal:' + speciesId,
      speciesId,
      variantId: 'normal',
      island: ISLAND,
      obtainedAt: now,
      maxHp: species.maxHp,
      hp: species.maxHp,
      attack: species.attack,
      status: 'active',
    });
  }
  return {
    state,
    positions,
    remaining: SEEDLINGS - starters.length,
    nextOrdinal: starters.length + 1,
  };
}

export function plantPaperTrial(trial, mode, target, now, plots = PAPER_PLOTS) {
  if (trial.state.scope !== SCOPE) throw Error('試遊専用のステージです');
  if (!trial.remaining) return { trial, treeId: null };
  const cell = plantingSite({
    cells: plots,
    occupied: new Set(Object.values(trial.positions)),
    blocked: new Set(),
    capacity: plots.length,
    autoLimit: 0.8,
    mode,
    target,
  });
  if (cell === null) return { trial, treeId: null };
  const state = rewardStudyTree(
    trial.state,
    {
      id: 'paper-demo-plant:' + trial.nextOrdinal,
      ordinal: trial.nextOrdinal,
      scope: SCOPE,
      island: ISLAND,
      at: now,
      confirmed: true,
    },
    now,
  );
  if (state === trial.state) return { trial, treeId: null };
  const treeId = state.trees.at(-1).id;
  return {
    treeId,
    trial: {
      state,
      positions: { ...trial.positions, [treeId]: cell },
      remaining: trial.remaining - 1,
      nextOrdinal: trial.nextOrdinal + 1,
    },
  };
}

// Position identity stays stable after harvesting and fusion. A consumed
// parent slot is freed; the fused tree uses the first parent's original plot.
export function updatePaperTrial(trial, action, now, id, applyAction) {
  if (trial.state.scope !== SCOPE) throw Error('試遊専用のステージです');
  if (!['harvest', 'collect', 'fusion'].includes(action.type))
    throw Error('紙庭園ではこの操作を利用できません');
  const state = applyAction(trial.state, action, now, id);
  const positions = { ...trial.positions };
  if (action.type === 'fusion' && state !== trial.state) {
    const event = state.events.find((row) => row.id === id && row.type === 'fusion');
    if (!event) throw Error('合成結果が見つかりません');
    const slot = positions[event.parentIds[0]];
    if (slot === undefined) throw Error('合成位置が見つかりません');
    for (const parentId of event.parentIds) delete positions[parentId];
    positions[event.treeId] = slot;
  }
  return { ...trial, state, positions };
}

function element(tag, label, className = '') {
  const result = document.createElement(tag);
  result.textContent = label;
  if (className) result.className = className;
  return result;
}

function button(label, action, disabled = false) {
  const result = element('button', label);
  result.type = 'button';
  result.disabled = disabled;
  result.addEventListener('click', action);
  return result;
}

const GARDENS = { 春: 'spring', 夏: 'summer', 秋: 'autumn', 冬: 'winter' };

// Centres on the 1200 × 800 premium paintings, independent of plant slots.
const EXHIBITS = {
  春: [
    ['cherry', 55, 514],
    ['pollen', 345, 278],
  ],
  夏: [
    ['wind-chime', 344, 135],
    ['sunflower', 62, 330],
    ['tide', 1010, 490],
  ],
  秋: [
    ['maple', 812, 84],
    ['leaves', 960, 294],
  ],
  冬: [['snowflake', 185, 653]],
};

function showExhibit(card, exhibit, trigger) {
  const source = element('a', '出典を開く（別タブ） · ' + exhibit.source.publisher);
  source.href = exhibit.source.url;
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  card.replaceChildren(
    element('h4', exhibit.title),
    element('p', exhibit.fact),
    source,
    button('解説を閉じる', () => {
      card.replaceChildren();
      trigger.focus();
    }),
  );
}

function islandExhibits(stage, toolbar, season, card) {
  const layer = element('div', '', 'nx-paper-exhibits');
  const controls = [...stage.children, ...toolbar.children, stage.nextElementSibling].filter(
    (node) => node && !node.inert,
  );
  const toggle = button('島の展示を探す', async () => {
    if (layer.isConnected) {
      layer.remove();
      for (const node of controls) node.inert = false;
      card.replaceChildren();
      toggle.textContent = '島の展示を探す';
      toggle.setAttribute('aria-pressed', 'false');
      return;
    }
    toggle.disabled = true;
    try {
      const { themeExhibitFact } = await import('./grove-theme-catalog.mjs');
      if (!stage.isConnected) return;
      layer.replaceChildren();
      const hint = '輪の中の展示物を選んでください。舞台は架空で、解説は現実の科学や歴史です。';
      card.textContent = hint;
      for (const [id, x, y] of EXHIBITS[season]) {
        const exhibit = themeExhibitFact(GARDENS[season] + '-garden', id);
        if (!exhibit) continue;
        const target = button('', () => {
          showExhibit(card, exhibit, target);
          card.focus();
        });
        target.setAttribute('aria-label', exhibit.title + 'の解説を読む');
        target.title = exhibit.title;
        target.style.left = 'max(24px, ' + x / 12 + '%)';
        target.style.top = y / 8 + '%';
        layer.append(target);
      }
      for (const node of controls) node.inert = true;
      stage.append(layer);
      toggle.textContent = '展示探索を終了';
      toggle.setAttribute('aria-pressed', 'true');
      layer.firstElementChild?.focus();
    } catch {
      card.textContent = '展示を読み込めませんでした。接続を確認し、もう一度お試しください。';
    } finally {
      toggle.disabled = false;
    }
  });
  toggle.setAttribute('aria-pressed', 'false');
  toolbar.prepend(toggle);
}

function exhibitGuide(season) {
  const guide = element('details', '', 'nx-grove-card');
  const summary = element('summary', '科学博物館の展示ガイド');
  const body = element('div', '');
  guide.append(summary, body);
  guide.ontoggle = async () => {
    if (!guide.open) return;
    body.textContent = '展示を読み込んでいます…';
    try {
      const { GROVE_THEMES, groveTheme, themeExhibitFact } =
        await import('./grove-theme-catalog.mjs');
      const themes = element('select', '');
      themes.setAttribute('aria-label', '展示テーマ');
      for (const theme of GROVE_THEMES) {
        const option = element('option', theme.name);
        option.value = theme.id;
        themes.append(option);
      }
      themes.value = (GARDENS[season] || 'spring') + '-garden';
      const objects = element('div', '', 'nx-grove-islandbar');
      const card = element('article', '');
      card.setAttribute('aria-live', 'polite');
      function showTheme() {
        const theme = groveTheme(themes.value);
        objects.replaceChildren();
        card.replaceChildren();
        for (const item of theme.exhibits) {
          const exhibit = themeExhibitFact(theme.id, item.id);
          if (!exhibit) continue;
          const trigger = button(exhibit.title, () => showExhibit(card, exhibit, trigger));
          objects.append(trigger);
        }
      }
      themes.onchange = showTheme;
      showTheme();
      body.replaceChildren(
        element('p', '舞台は架空です。展示物を選ぶと、現実の科学や歴史を読めます。'),
        themes,
        objects,
        card,
      );
    } catch {
      body.textContent = '展示を読み込めませんでした。接続を確認し、もう一度開いてください。';
    }
  };
  return guide;
}

const CLASSIC_ART = {
  version: 'classic',
  plots: PAPER_PLOTS,
  animate: animatePaper,
  drawTree: drawPaperTree,
  visitor: paperVisitor,
};

export function mountPaperTrial(root, applyAction, materialName, art = CLASSIC_ART) {
  let trial = createPaperTrial(Date.now());
  let night = false;
  let season = '春';
  let newTreeId = null;
  let lastEvent = null;
  const live = element('p', '', 'nx-grove-tip');
  live.setAttribute('role', 'status');
  function plant(mode, target) {
    try {
      const result = plantPaperTrial(trial, mode, target, Date.now(), art.plots);
      trial = result.trial;
      newTreeId = result.treeId;
      lastEvent = null;
      live.textContent = newTreeId
        ? '苗木が折り開いて、紙の木になりました。'
        : '空き地または苗木がありません。自動植樹は密度80%で停止します。';
      render();
    } catch (error) {
      live.textContent = error.message || '植樹できませんでした。';
    }
  }
  function run(type, data) {
    try {
      const id = 'paper-demo-action:' + crypto.randomUUID();
      trial = updatePaperTrial(trial, { type, data }, Date.now(), id, applyAction);
      lastEvent = trial.state.events.find((row) => row.id === id);
      newTreeId = lastEvent?.type === 'fusion' ? lastEvent.treeId : null;
      live.textContent = '試遊の操作が完了しました。';
      render();
    } catch (error) {
      live.textContent = error.message || '操作できませんでした。';
    }
  }
  function render() {
    const { state, positions, remaining } = trial;
    const trees = state.trees.filter((tree) => tree.status === 'active');
    const toolbar = element('div', '', 'nx-grove-islandbar');
    const site = element('select', '');
    site.setAttribute('aria-label', '植樹する空き地');
    for (const plot of art.plots) {
      if (Object.values(positions).includes(plot.i)) continue;
      const option = element('option', '空き地 ' + (plot.i + 1));
      option.value = String(plot.i);
      site.append(option);
    }
    toolbar.append(
      element('strong', '試遊苗木 ' + remaining + '本'),
      site,
      button(
        '選択した空き地に植樹',
        () => plant('manual', Number(site.value)),
        !remaining || !site.options.length,
      ),
      button('自動植樹', () => plant('auto'), !remaining || trees.length >= 9),
      button(night ? '昼にする' : '夜にする', () => {
        night = !night;
        newTreeId = null;
        lastEvent = null;
        render();
      }),
      button('紙庭園をリセット', () => {
        trial = createPaperTrial(Date.now());
        newTreeId = null;
        lastEvent = null;
        night = false;
        live.textContent = '試遊だけをリセットしました。';
        render();
      }),
    );
    if (art.version === 'premium') {
      const preview = element('select', '');
      preview.setAttribute('aria-label', '景色の季節（試遊のみ）');
      for (const [key, map] of Object.entries(art.landscapes))
        preview.add(new Option((key === '庭' ? '従来' : key) + '・' + map.name, key));
      preview.value = season;
      preview.onchange = async () => {
        const next = preview.value;
        preview.disabled = true;
        try {
          const landscape = await art.loadSeason(next);
          if (!root.contains(preview)) return;
          art = landscape;
          season = next;
        } catch {
          if (!root.contains(preview)) return;
          preview.value = season;
          preview.disabled = false;
          live.textContent = '景色を読み込めませんでした。もう一度お試しください。';
          return;
        }
        newTreeId = lastEvent = null;
        live.textContent = art.landscapes[season].name + 'です。樹種や収穫条件は変わりません。';
        render();
        root.querySelector('.nx-grove-islandbar select:last-child')?.focus();
      };
      toolbar.append(preview);
    }
    const scene = groveScene({
      trees,
      animals: state.animals.filter((animal) => animal.status === 'active'),
      biome: islandBiome(ISLAND),
      patterns: [],
      nightPreview: night,
      credits: availableHarvestOrdinals(state),
      inventory: state.inventory,
      demo: true,
      run,
      lastEvent,
      paper: {
        stageId: STAGE_ID,
        ...art,
        season,
        harvestId: lastEvent?.type === 'harvest' ? lastEvent.treeId : null,
        positions,
        newTreeId,
        onPlant: remaining ? (plot) => plant('manual', plot) : null,
      },
    });
    const exhibit = element('article', '', 'nx-paper-fact');
    exhibit.tabIndex = -1;
    exhibit.setAttribute('aria-live', 'polite');
    if (art.version === 'premium' && EXHIBITS[season])
      islandExhibits(scene.querySelector('.nx-grove-stage'), toolbar, season, exhibit);
    const materials = element('div', '', 'nx-grove-pocket');
    materials.append(element('strong', '試遊素材'));
    for (const [id, quantity] of Object.entries(state.inventory)) {
      if (quantity <= 0) continue;
      materials.append(element('span', materialName(id) + ' × ' + quantity));
    }
    if (!Object.keys(state.inventory).length)
      materials.append(element('small', '収穫した素材が入ります。'));
    root.replaceChildren(
      element(
        'p',
        '独立試遊。学習実績には反映されず、画面を離れる・版を切り替えるとリセットされます。',
        'muted',
      ),
      toolbar,
      live,
      exhibitGuide(season),
      exhibit,
      scene,
      materials,
    );
  }
  render();
}
