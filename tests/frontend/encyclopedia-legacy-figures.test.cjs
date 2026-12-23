const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('individual lessons resolve all legacy figure files', () => {
  const base = path.join(__dirname, '../../assets/world-encyclopedia');
  for (const file of fs.readdirSync(path.join(base, 'items'))) {
    if (!file.endsWith('.json')) continue;
    const { items } = JSON.parse(fs.readFileSync(path.join(base, 'items', file), 'utf8'));
    for (const figure of items[path.basename(file, '.json')].figures ?? []) {
      assert.ok(fs.statSync(path.join(base, figure.path)).isFile(), figure.path);
    }
  }
});
