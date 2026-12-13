const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('frontend/world/observation-repository.js', 'utf8');
const createDemand = vm.runInNewContext(source + '\ncreateObservationDemand');

test('optional load is not started until requested and shares a successful request', async () => {
  const demand = createDemand();
  let calls = 0;
  const task = async () => {
    calls++;
    return true;
  };
  assert.equal(calls, 0);
  const first = demand.run('day', task);
  assert.equal(demand.run('day', task), first);
  assert.equal(await first, true);
  assert.equal(await demand.run('day', task), true);
  assert.equal(calls, 1);
});

test('failure permits retry', async () => {
  const demand = createDemand();
  const fail = async () => {
    throw Error('offline');
  };
  assert.equal(await demand.run('day', fail), false);
  assert.equal(await demand.run('day', async () => true), true);
});

test('reset and date change reject old completion', async () => {
  const demand = createDemand();
  let release;
  let began;
  const started = new Promise((resolve) => {
    began = resolve;
  });
  const task = async (active) => {
    await new Promise((resolve) => {
      release = resolve;
      began();
    });
    return active();
  };
  const old = demand.run('old', task);
  await started;
  demand.reset();
  const fresh = demand.run('new', async () => true);
  release();
  assert.equal(await old, false);
  assert.equal(await fresh, true);
});

const template = fs.readFileSync('frontend/world/world.template.js', 'utf8');
const coverageSource = template.match(/  function coverageCountLabel\([\s\S]*?\n  }/)[0];
const coverageCountLabel = vm.runInNewContext(coverageSource + '\ncoverageCountLabel');

test('unloaded annual and monthly statistics are not reported as zero saved', () => {
  assert.equal(coverageCountLabel(0, 9, 9), '期間統計未確認（9項目）');
  assert.equal(
    coverageCountLabel(2, 10, 8),
    '確認済み保存値 2 / 2 ｜ 期間統計未確認 8項目（全10項目）',
  );
  assert.equal(coverageCountLabel(5, 9, 0), '5 / 9 選択日・期間統計の保存値あり');
  assert.equal(coverageCountLabel(0, 9, 0), '0 / 9 選択日・期間統計の保存値あり');
});
