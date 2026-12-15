const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '../..');
const window = {};
vm.runInNewContext(fs.readFileSync(path.join(root, 'frontend/home/character-art.js'), 'utf8'), {
  window,
});
const { characters, dailyJoy, expressions } = window.NexusCharacterArt;

test('the six official characters use the original atlas and explicitly mark unproduced art', () => {
  assert.equal(characters.map(({ id }) => id).join(), 'asto,terra,meteo,labo,rio,infra');
  for (const [index, { id, images }] of characters.entries()) {
    assert.equal(images.joy.src, 'assets/startup/observers.webp');
    assert.equal(images.joy.position, 20 * index);
    assert.equal(images.joy.scale, 6);
    for (const art of Object.values(images).filter(Boolean)) {
      assert.ok(fs.existsSync(path.join(root, art.src)), art.src);
    }
    for (const key of Object.keys(expressions).filter((key) => key !== 'joy')) {
      assert.equal(images[key], key === 'neutral' ? images.portrait : null);
    }
    assert.equal(images.portrait?.src, id === 'labo' ? 'assets/startup/labo.webp' : undefined);
  }
});

test('the observer rotation preserves the atlas order and changes at JST midnight', () => {
  const midnight = Date.parse('2026-12-14T00:00:00+09:00');
  const positions = Array.from(
    { length: 6 },
    (_, day) => dailyJoy(midnight + day * 86400000).position,
  );
  assert.deepEqual(positions, [100, 0, 20, 40, 60, 80]);
  assert.equal(dailyJoy(midnight - 1).position, 80);
});
