const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const modulePath = path.join(__dirname, '../../frontend/world/osaka-representatives.js');
const source = fs.readFileSync(modulePath, 'utf8');
const exportsScript = source + '\n({rowIn, chooseOsakaRepresentatives})';
const { rowIn, chooseOsakaRepresentatives } = vm.runInNewContext(exportsScript);
test('Osaka representatives preserve preference and count unique stations', () => {
  const rows = [
    { record_id: 'a', metric_id: 'AIR.07', location_id: 'osaka-air-all:大阪市:出来島小学校' },
    { record_id: 'b', metric_id: 'AIR.07', location_id: 'osaka-air-all:吹田市:局' },
    { record_id: 'c', metric_id: 'AIR.07', location_id: 'osaka-air-all:吹田市:局' },
  ];
  assert.equal(chooseOsakaRepresentatives(rows).picks[0].record_id, 'a');
  const selected = chooseOsakaRepresentatives(rows, new Map([['AIR.07', rows[1].location_id]]));
  assert.equal(selected.picks[0].record_id, 'b');
  assert.equal(selected.counts.get('AIR.07'), 2);
  assert.throws(() => chooseOsakaRepresentatives([{}]), /形式不正/);
});
test('record filter encodes record IDs', () => {
  assert.equal(rowIn(['a', 'b']), 'in.("a","b")');
});
