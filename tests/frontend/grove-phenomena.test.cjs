const test = require('node:test');
const assert = require('node:assert/strict');
const effects = import('../../frontend/study/grove-phenomena.mjs');

test('trial weights, island identity and transient tree rotation', async () => {
  const { trialSighting, treeTilt } = await effects;
  const counts = Array(6).fill(0);
  for (let ticket = 0; ticket < 10000; ticket++)
    counts[trialSighting('ground:ocean:0', ticket, 1).tier]++;
  assert.deepEqual(counts, [7000, 2400, 500, 90, 9, 1]);
  assert.throws(() => trialSighting('ground:ocean:00', 0, 1));
  assert.throws(() => trialSighting('ground:ocean:0', 10000, 1));
  assert.equal(trialSighting('ground:meadow:0', 0, 1, true).id, 'meteors');
  assert.ok(treeTilt({ id: 'tsunami', alpha: 1, p: 0.5 }, 700) > 1);
  assert.equal(treeTilt(null, 700), 0);
});
test('skip, replay, reduced motion and particle cap', async () => {
  const { trialPlayer } = await effects;
  const controls = [];
  const player = trialPlayer(
    'volcano',
    {
      n: () => ({ append() {}, setAttribute() {} }),
      button(text, click) {
        const control = { text, click };
        controls.push(control);
        return control;
      },
    },
    false,
    () => {},
  );
  const [play, skip] = controls;
  play.click();
  const first = player.update(0, false);
  assert.ok(first.count <= 40);
  skip.click();
  assert.equal(player.update(100, false), null);
  play.click();
  assert.deepEqual(player.update(200, false), first);
  for (let i = 1; i <= 60; i++) player.update(200 + 100 * i, false);
  assert.equal(player.active, false);
  play.click();
  assert.equal(player.update(7000, true).p, 0.5);
  assert.equal(player.update(17000, true), null);
});
