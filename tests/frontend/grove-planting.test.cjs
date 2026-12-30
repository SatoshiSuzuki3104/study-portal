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
