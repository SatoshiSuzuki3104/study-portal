const assert = require('node:assert/strict');
const test = require('node:test');

test('weighted bird catalog is complete and each species has distinct visible animated pixel frames', async () => {
  const { SPECIES, chooseSpecies, drawBird } =
    await import('../../frontend/home/hidden-bird-art.mjs');
  assert.equal(
    Object.values(SPECIES).reduce((total, item) => total + item.weight, 0),
    100,
  );
  assert.equal(chooseSpecies(0), 'woodcock');
  assert.equal(chooseSpecies(0.999), 'shoebill');
  const draws = Array.from({ length: 100 }, (_, index) => chooseSpecies((index + 0.5) / 100));
  for (const [id, item] of Object.entries(SPECIES)) {
    assert.equal(draws.filter((value) => id === value).length, item.weight);
  }
  const images = new Set();
  for (const id of Object.keys(SPECIES)) {
    const frames = new Set();
    for (let phase = 0; phase < 8; phase++) {
      let pixels = [];
      const stack = [];
      let point = [0, 0];
      const context = {
        clearRect() {
          pixels = Array(32 * 28).fill('transparent');
        },
        save() {
          stack.push([...point]);
        },
        restore() {
          point = stack.pop();
        },
        translate(x, y) {
          point = [point[0] + x, point[1] + y];
        },
        fillRect(x, y, w, h) {
          assert.ok(w > 0 && h > 0);
          for (let px = x + point[0]; px < x + w + point[0]; px++)
            for (let py = y + point[1]; py < y + h + point[1]; py++)
              if (px >= 0 && px < 32 && py >= 0 && py < 28) pixels[py * 32 + px] = this.fillStyle;
        },
      };
      drawBird({ getContext: () => context }, id, phase);
      assert.ok(pixels.filter((pixel) => pixel !== 'transparent').length > 60);
      const signature = JSON.stringify(pixels);
      frames.add(signature);
      if (phase === 0) images.add(signature);
      assert.equal(stack.length, 0);
    }
    assert.ok(frames.size > 1, id);
  }
  assert.equal(images.size, Object.keys(SPECIES).length);
});

test('field guide covers every bird and medal tiers derive from distinct existing sightings', async () => {
  const { SPECIES, BIRD_GUIDE, BIRD_MEDALS, birdMedals } =
    await import('../../frontend/home/hidden-bird-art.mjs');
  assert.deepEqual(Object.keys(BIRD_GUIDE), Object.keys(SPECIES));
  for (const guide of Object.values(BIRD_GUIDE)) {
    for (const key of ['scientific', 'habitat', 'reason', 'behavior', 'sourceName']) {
      assert.ok(guide[key].length > 0);
    }
    assert.equal(new URL(guide.source).protocol, 'https:');
  }
  assert.deepEqual(
    BIRD_MEDALS.map((medal) => medal.threshold),
    [1, 5, 20, 50],
  );
  for (const count of [0, 1, 4, 5, 19, 20, 49, 50, 51]) {
    const rows = Array.from({ length: count }, (_, i) => ({
      id: 'bird-' + i,
      species: 'woodcock',
    }));
    const result = birdMedals([...rows, ...rows, { id: 'unknown', species: 'unknown' }]);
    assert.equal(result.counts.woodcock, count);
    assert.equal(result.counts.tit, 0);
    assert.equal(
      result.species.woodcock.earned.length,
      BIRD_MEDALS.filter((medal) => count >= medal.threshold).length,
    );
    assert.equal(
      result.species.woodcock.next?.threshold,
      BIRD_MEDALS.find((medal) => count < medal.threshold)?.threshold,
    );
    assert.equal(result.allDiscovered, false);
  }
  const all = Object.keys(SPECIES).map((species) => ({ id: species, species }));
  assert.equal(birdMedals(all).allDiscovered, true);
});
