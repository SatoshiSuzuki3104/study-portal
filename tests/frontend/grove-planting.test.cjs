const test = require('node:test');
const assert = require('node:assert/strict');

async function fixture() {
  const { plantingSite } = await import('../../frontend/study/grove-planting.mjs');
  const { islandCells } = await import('../../frontend/study/grove-scene.mjs');
  const cells = islandCells();
  const occupied = new Set();
  const blocked = new Set();
  const select = (options) =>
    plantingSite({
      cells,
      occupied,
      blocked,
      capacity: cells.length,
      autoLimit: 0.8,
      mode: 'auto',
      ...options,
    });
  return { cells, occupied, blocked, select };
}

test('自動は既存順から開始し、密度上限で停止。手動は残り枠のみ使用', async () => {
  const { cells, occupied, select } = await fixture();
  assert.equal(select(), cells.find((c) => c.order === 0).i);
  for (let n = 0; n < 20; n++) {
    const i = select();
    assert.equal(select({ cells: [...cells].reverse() }), i);
    assert.equal(occupied.size, n);
    assert.notEqual(i, null);
    occupied.add(i);
  }
  assert.equal(occupied.size, 20);
  assert.equal(select(), null);
  for (const { i } of cells) {
    const manual = () => select({ mode: 'manual', target: i });
    if (!occupied.has(i)) assert.equal(manual(), i);
    occupied.add(i);
    assert.equal(manual(), null);
  }
  assert.equal(select({ autoLimit: 1 }), null);
});

test('島別の道・水面・定員と最寄りの木までの距離を考慮', async () => {
  const { select, occupied, blocked } = await fixture();
  occupied.add(0);
  blocked.add(4);
  assert.equal(select(), 20);
  assert.equal(select({ mode: 'manual', target: 4 }), null);
  assert.equal(select({ capacity: 1 }), null);
  assert.equal(select({ autoLimit: 0 }), null);
  assert.equal(select({ occupied: new Set(), blocked: new Set(), mode: 'manual', target: 0 }), 0);
  assert.throws(() => select({ autoLimit: NaN }));
  occupied.add(25);
  assert.throws(() => select());
});

test('B free placement: exact manual point, mature root/terrain rejection and no silent fallback', async () => {
  const { naturalPlantingSite } = await import('../../frontend/study/grove-planting.mjs');
  const options = {
    bounds: { left: 0, right: 1200, top: 320, bottom: 740 },
    occupied: [{ x: 500, y: 500, rx: 40, ry: 20 }],
    blocked: [{ x: 620, y: 530, rx: 50, ry: 40 }],
    footprint: () => ({ rx: 40, ry: 20 }),
    capacity: 25,
    mode: 'manual',
  };
  const at = (x, y) => naturalPlantingSite({ ...options, target: { x, y } });
  assert.deepEqual(at(277.3, 473.7), { x: 277.3, y: 473.7, rx: 40, ry: 20 });
  assert.equal(at(10, 500), null);
  assert.equal(at(520, 500), null);
  assert.equal(at(620, 530), null);
  assert.equal(at(NaN, 400), null);
  assert.equal(naturalPlantingSite({ ...options, capacity: 1, target: { x: 250, y: 500 } }), null);
  assert.equal(naturalPlantingSite({ ...options, mode: 'auto', capacity: 1, seed: 'a' }), null);
  const before = structuredClone(options.occupied);
  const auto = () => naturalPlantingSite({ ...options, mode: 'auto', seed: 'same tree' });
  assert.ok(auto());
  assert.deepEqual(auto(), auto());
  assert.deepEqual(options.occupied, before);
});

test('B meadow pilot: stable incremental positions at 1/11/25, non-grid, no root overlap', async () => {
  const { naturalMeadowPlots } = await import('../../frontend/study/grove-scene.mjs');
  const { meadowPlantFootprint } = await import('../../frontend/study/grove-planting.mjs');
  for (let seed = 0; seed < 40; seed++) {
    const trees = Array.from({ length: 25 }, (_, i) => ({ id: seed + ':' + i }));
    const full = naturalMeadowPlots(trees);
    assert.equal(full.length, 25);
    assert.deepEqual(full.slice(0, 1), naturalMeadowPlots(trees.slice(0, 1)));
    assert.deepEqual(full.slice(0, 11), naturalMeadowPlots(trees.slice(0, 11)));
    assert.deepEqual(full, naturalMeadowPlots(structuredClone(trees)));
    assert.ok(new Set(full.map((cell) => cell.y)).size > 20);
    for (const [index, cell] of full.entries()) {
      assert.ok(cell.x > 93 && cell.x < 1107 && cell.y > 330 && cell.y < 740);
      const root = meadowPlantFootprint(cell);
      for (const next of full.slice(index + 1)) {
        const other = meadowPlantFootprint(next);
        assert.ok(
          Math.hypot(
            (root.x - other.x) / (root.rx + other.rx),
            (root.y - other.y) / (root.ry + other.ry),
          ) >= 1,
        );
        assert.equal(Math.sign(cell.y - next.y), Math.sign(cell.size - next.size));
      }
    }
  }
});

test('B ground actors respect roots at full occupancy without treating the canopy as a wall', async () => {
  const { animalTrail, animalScale, naturalMeadowPlots } =
    await import('../../frontend/study/grove-scene.mjs');
  const { rootClearance, meadowPlantFootprint } =
    await import('../../frontend/study/grove-planting.mjs');
  const { SPECIES } = await import('../../frontend/study/grove-catalog.mjs');
  const root = { x: 500, y: 500, rx: 28, ry: 12 };
  assert.equal(rootClearance(root, 450, 20, 8), null);
  assert.deepEqual(rootClearance(root, 500, 20, 8), [452, 548]);
  const plants = naturalMeadowPlots(Array.from({ length: 25 }, (_, i) => ({ id: 'plant:' + i })));
  let canopyCrossings = 0;
  for (const species of SPECIES.filter(
    (row) => row.biomeId === 'meadow' && row.motion === 'walk',
  )) {
    const entries = plants.map((cell) => ({ cell }));
    const route = animalTrail('meadow', species, 0, entries, 1, [], true);
    assert.ok(route, species.id);
    assert.equal(route.size, animalScale(species.id) * (0.42 + route.y / 1100));
    for (const cell of plants) {
      const interval = rootClearance(
        meadowPlantFootprint(cell),
        route.y,
        42 * route.size,
        15 * route.size,
      );
      assert.ok(
        !interval ||
          route.start + route.length <= interval[0] + 1e-9 ||
          route.start >= interval[1] - 1e-9,
      );
      if (
        route.y < cell.y &&
        route.y >= cell.y - 190 * cell.size &&
        route.start < cell.x &&
        route.start + route.length > cell.x
      )
        canopyCrossings++;
    }
  }
  assert.ok(canopyCrossings > 0);
});

test('meadow walk routes avoid roots across depth changes at full occupancy', async () => {
  const { animalTrail, meadowAnimalRoute, meadowSegmentClear } =
    await import('../../frontend/study/grove-scene.mjs');
  const { demoMeadowLayout, meadowCell, meadowPlantFootprint } =
    await import('../../frontend/study/grove-planting.mjs');
  const { SPECIES } = await import('../../frontend/study/grove-catalog.mjs');
  const species = SPECIES.filter((row) => row.biomeId === 'meadow' && row.motion === 'walk');
  let turns = 0;
  for (let seed = 0; seed < 12; seed++) {
    const ids = Array.from({ length: 25 }, (_, i) => 'route:' + seed + ':' + i);
    const layout = demoMeadowLayout(ids, 'route-seed');
    assert.ok(layout.every((row) => row.position));
    const entries = layout.map((row, i) => ({ cell: meadowCell(row.position, i) }));
    const roots = entries.map(({ cell }) => meadowPlantFootprint(cell));
    for (const animal of species) {
      const trail = animalTrail('meadow', animal, 0, entries, 1, [], true);
      assert.ok(trail);
      const route = meadowAnimalRoute(animal, trail, entries);
      assert.ok(route.size >= trail.size);
      for (let i = 1; i < route.points.length; i++)
        assert.ok(meadowSegmentClear(route.points[i - 1], route.points[i], roots, route.size));
      if (route.points.some((point) => point.y !== trail.y)) turns++;
    }
  }
  assert.ok(turns >= 12);
});
