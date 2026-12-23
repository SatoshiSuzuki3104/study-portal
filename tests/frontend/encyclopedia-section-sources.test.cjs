const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('each individual lesson chapter identifies its sources within the same revision', () => {
  const base = path.join(__dirname, '../../assets/world-encyclopedia');
  for (const file of fs.readdirSync(path.join(base, 'items'))) {
    if (!file.endsWith('.json')) continue;
    const read = (dir) => JSON.parse(fs.readFileSync(path.join(base, dir, file), 'utf8'));
    const entry = read('items').items[path.basename(file, '.json')];
    assert.equal(entry.revision, read('status').revision, file);
    const ids = new Set(entry.references.map((source) => source.id));
    assert.equal(ids.size, entry.references.length, file);
    for (const section of Object.values(entry.article.sections).flat()) {
      const label = file + ' ' + section.title;
      assert.ok(Array.isArray(section.refs) && section.refs.length > 0, label);
      assert.equal(new Set(section.refs).size, section.refs.length, label);
      for (const id of section.refs) assert.ok(ids.has(id), label + ' ' + id);
    }
  }
});
