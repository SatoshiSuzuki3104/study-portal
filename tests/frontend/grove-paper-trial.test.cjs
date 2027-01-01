const assert = require('node:assert/strict');
const { test } = require('node:test');

const load = async () => ({
  ...(await import('../../frontend/study/grove-paper-trial.mjs')),
  ...(await import('../../frontend/study/grove-paper-art.mjs')),
  ...(await import('../../frontend/study/grove-ecosystem.mjs')),
  ...(await import('../../frontend/study/grove-mvp.mjs')),
  ...(await import('../../frontend/study/grove-ui.mjs')),
});

const NOW = Date.parse('2026-12-30T12:00:00+09:00');

test('独立試遊のみ・実際の地下11階を無断解放しない', async () => {
  const { createPaperTrial, createEcosystem, groveStageId, resolveGroveStage, plantPaperTrial } =
    await load();
  const actual = createEcosystem('actual-user', 'actual-seed');
  const before = structuredClone(actual);
  const id = groveStageId('b11', 'cherry');
  assert.equal(id, 'b11:cherry:0');
  assert.equal(resolveGroveStage(actual, actual.scope, id).unlocked, false);
  const demo = createPaperTrial(NOW);
  assert.notEqual(demo.state.scope, actual.scope);
  assert.equal(demo.state.trees.length, 6);
  assert.equal(demo.remaining, 6);
  assert.deepEqual(actual, before);
  assert.throws(() => plantPaperTrial({ ...demo, state: actual }, 'manual', 3, NOW));
});

test('手動植樹は固定アンカー・衝突拒否・自動密度上限・満杯で失わない', async () => {
  const { createPaperTrial, plantPaperTrial, PAPER_PLOTS } = await load();
  let trial = createPaperTrial(NOW);
  const initial = structuredClone(trial);
  assert.equal(new Set(PAPER_PLOTS.map((cell) => cell.i)).size, PAPER_PLOTS.length);
  assert.equal(plantPaperTrial(trial, 'manual', 0, NOW).trial, trial);
  assert.equal(plantPaperTrial(trial, 'manual', 999, NOW).trial, trial);
  const first = plantPaperTrial(trial, 'manual', 3, NOW);
  assert.ok(first.treeId);
  assert.equal(first.trial.positions[first.treeId], 3);
  assert.equal(first.trial.remaining, 5);
  assert.deepEqual(trial, initial);
  trial = first.trial;
  for (let i = 0; i < 2; i++) trial = plantPaperTrial(trial, 'auto', null, NOW).trial;
  assert.equal(Object.keys(trial.positions).length, 9);
  assert.equal(plantPaperTrial(trial, 'auto', null, NOW).trial, trial);
  for (const plot of PAPER_PLOTS) {
    if (Object.values(trial.positions).includes(plot.i)) continue;
    trial = plantPaperTrial(trial, 'manual', plot.i, NOW).trial;
  }
  assert.equal(trial.remaining, 0);
  assert.equal(Object.keys(trial.positions).length, 12);
  assert.equal(new Set(Object.values(trial.positions)).size, 12);
  assert.equal(plantPaperTrial(trial, 'manual', 0, NOW).trial, trial);
  assert.equal(
    new Set(trial.state.events.filter((row) => row.type === 'tree').map((row) => row.ordinal)).size,
    12,
  );
});

test('収穫は既存reducerを使い、試遊権を一回消費して位置を維持する', async () => {
  const { createPaperTrial, updatePaperTrial, availableHarvestOrdinals, applyGroveAction } =
    await load();
  const trial = createPaperTrial(NOW);
  const before = structuredClone(trial);
  const treeId = trial.state.trees[0].id;
  const action = { type: 'harvest', data: { treeId, ordinal: 1 } };
  const after = updatePaperTrial(trial, action, NOW, 'paper-action-1', applyGroveAction);
  assert.equal(after.state.inventory['tree-material-cherry-tree'], 1);
  assert.equal(availableHarvestOrdinals(after.state).length, 5);
  assert.deepEqual(after.positions, trial.positions);
  const replay = updatePaperTrial(after, action, NOW, 'paper-action-2', applyGroveAction);
  assert.deepEqual(replay.state, after.state);
  assert.deepEqual(trial, before);
  assert.throws(() =>
    updatePaperTrial(
      trial,
      { type: 'exercise', data: { island: 5 } },
      NOW,
      'bad',
      applyGroveAction,
    ),
  );
});

test('紙の木・背景を2Dの別レイヤーとして描画しReduced Motionで止める', async () => {
  const { createPaperTrial, PAPER_PLOTS, drawPaperTree, animatePaper } = await load();
  const { TREE_SPECIES } = await import('../../frontend/study/grove-tree-catalog.mjs');
  const species = TREE_SPECIES.find((tree) => tree.id === 'cherry-tree');
  const calls = [];
  const ctx = new Proxy(
    {},
    {
      get(target, key) {
        if (key === 'createLinearGradient') return () => ({ addColorStop() {} });
        if (key in target) return target[key];
        return (...args) => {
          for (const arg of args) if (typeof arg === 'number') assert.ok(Number.isFinite(arg), key);
          calls.push(key);
        };
      },
    },
  );
  const canvas = { width: 1200, height: 800, getContext: () => ctx };
  const surface = { getContext: () => ctx };
  const stage = { dataset: {}, isConnected: true, closest: () => ({}) };
  const title = {};
  let frames = 0;
  const originals = [global.document, global.matchMedia, global.requestAnimationFrame];
  global.document = { createElement: () => surface, hidden: false };
  global.matchMedia = () => ({ matches: true });
  global.requestAnimationFrame = () => {
    frames++;
  };
  try {
    drawPaperTree(ctx, species, 0, 0, 1, 0.2);
    const trial = createPaperTrial(NOW);
    const entries = trial.state.trees.map((tree) => ({
      tree,
      species: TREE_SPECIES.find((row) => row.id === tree.speciesId),
      cell: PAPER_PLOTS.find((cell) => cell.i === trial.positions[tree.id]),
    }));
    animatePaper({ stage, canvas, entries, visitors: [], title, nightPreview: false });
    assert.equal(stage.dataset.phase, '昼');
    assert.match(title.textContent, /紙庭園/);
    assert.ok(calls.includes('drawImage'));
    assert.ok(calls.includes('rotate'));
    assert.ok(calls.filter((key) => key === 'fill').length > 100);
    assert.equal(frames, 1);
  } finally {
    [global.document, global.matchMedia, global.requestAnimationFrame] = originals;
  }
});

test('新版の全12区画は旧版と同じ永続しない植樹IDを持ち、模型を分類する', async () => {
  const { createPaperTrial, plantPaperTrial, PAPER_PLOTS } = await load();
  const { PREMIUM_PLOTS, premiumTreeModel } =
    await import('../../frontend/study/grove-paper-premium.mjs');
  assert.deepEqual(
    PREMIUM_PLOTS.map(({ i }) => i),
    PAPER_PLOTS.map(({ i }) => i),
  );
  assert.ok(PREMIUM_PLOTS.every(({ x }) => x < 450 || x > 750));
  assert.equal(premiumTreeModel({ id: 'cherry-tree' }), 'blossom');
  assert.equal(premiumTreeModel({ id: 'pantry-apple' }), 'fruit');
  assert.equal(premiumTreeModel({ id: 'constellation-i' }), 'celestial');
  let trial = createPaperTrial(NOW);
  for (const { i } of PREMIUM_PLOTS) {
    if (Object.values(trial.positions).includes(i)) continue;
    trial = plantPaperTrial(trial, 'manual', i, NOW, PREMIUM_PLOTS).trial;
  }
  assert.equal(trial.remaining, 0);
  assert.equal(new Set(Object.values(trial.positions)).size, 12);
});

test('四季の植樹区画は地図ごとに異なり、同じ12本を収容できる', async () => {
  const { seasonalPlots } = await import('../../frontend/study/grove-paper-premium.mjs');
  const maps = [...'春夏秋冬庭'].map(seasonalPlots);
  assert.equal(new Set(maps.map((cells) => JSON.stringify(cells))).size, maps.length);
  for (const cells of maps) {
    assert.equal(cells.length, 12);
    for (const [index, cell] of cells.entries()) {
      assert.equal(cell.i, index);
      assert.ok(cell.x > 60 && cell.x < 1140 && cell.y > 110 && cell.y < 740);
      for (const other of cells.slice(index + 1)) {
        assert.ok(Math.hypot(cell.x - other.x, cell.y - other.y) > 100);
      }
    }
  }
});

test('厚紙の影は根元を動かさず、反転した樹木でも光源と反対側へ伸びる', async () => {
  const { paperProjection } = await import('../../frontend/study/grove-paper-premium.mjs');
  for (const night of [false, true]) {
    for (const flip of [false, true]) {
      for (const spread of [0.12, 0.5, 1]) {
        const [a, b, c, d, x, y] = paperProjection(night, spread, flip);
        assert.deepEqual([b, x, y], [0, 0, 0]);
        assert.equal(a, flip ? -spread : spread);
        assert.equal(-58 * c < 0, night);
        assert.ok(-58 * d > 0 && -58 * d < 13);
      }
    }
  }
});

test('全6景の満植時に動物の全身が揺れる樹冠・根・画面端を避ける', async () => {
  const { visitorPose, seasonalPlots } =
    await import('../../frontend/study/grove-paper-premium.mjs');
  const { classicPose, PAPER_PLOTS } = await load();
  for (const season of '春夏秋冬庭旧') {
    const classic = season === '旧';
    const cells = classic ? PAPER_PLOTS : seasonalPlots(season);
    for (const id of ['sakura-deer', 'white-eye', 'petal-butterfly']) {
      for (let frame = 0; frame < 480; frame++) {
        const time = frame / 24;
        const { x, y, size } = classic ? classicPose({ id }, time) : visitorPose(season, id, time);
        const r = size / 2;
        assert.ok(x >= r && x + r <= 1200 && y >= r && y + r <= 800);
        for (const cell of cells) {
          assert.ok(
            Math.abs(cell.x - x) >= r + 117 * cell.size ||
              y + r <= cell.y - (classic ? 225 : 210) * cell.size ||
              y - r >= cell.y + 12,
            season + ' ' + id + ' / ' + cell.i + ' / ' + frame,
          );
        }
      }
    }
  }
});

test('B11 春の花びらは着水後に橋の下で隠れ、滝の手前で消える', async () => {
  const { streamPetalPose } = await import('../../frontend/study/grove-paper-premium.mjs');
  assert.equal(streamPetalPose(2).y, 283);
  assert.equal(streamPetalPose(10).opacity, 0);
  for (let step = 0; step < 1000; step++) {
    const { x, y, opacity } = streamPetalPose(step / 100);
    if (y >= 312 && y <= 384) assert.equal(opacity, 0);
    if (y >= 400 && y <= 530 && opacity > 0) assert.ok(x >= 130 && x <= 208);
  }
});
