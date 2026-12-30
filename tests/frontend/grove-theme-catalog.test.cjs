const test = require('node:test');
const assert = require('node:assert/strict');
const load = () => import('../../frontend/study/grove-theme-catalog.mjs');

test('21 unique themes retain legacy biome references and 105 distinct exhibit slots', async () => {
  const { GROVE_THEMES, validThemeReferences } = await load();
  assert.equal(GROVE_THEMES.length, 21);
  assert.equal(new Set(GROVE_THEMES.map((theme) => theme.id)).size, 21);
  assert.ok(validThemeReferences());
  assert.equal(GROVE_THEMES.flatMap((theme) => theme.exhibits).length, 105);
  for (const theme of GROVE_THEMES) {
    assert.equal(new Set(theme.exhibits.map((row) => row.id)).size, 5);
    assert.ok(theme.fictionalStage);
    assert.ok(theme.eventMotif);
    assert.ok(Object.isFrozen(theme));
  }
});

test('all group-local anchors have valid unique positions and variable capacities', async () => {
  const { GROVE_THEMES, groveTheme } = await load();
  assert.equal(groveTheme('cosmos').groups.length, 3);
  assert.equal(groveTheme('cosmos').anchorCount, 20);
  assert.equal(
    new Set(GROVE_THEMES.flatMap((theme) => theme.groups.map((group) => group.layout))).size,
    3,
  );
  assert.ok(new Set(GROVE_THEMES.map((theme) => theme.anchorCount)).size > 1);
  for (const theme of GROVE_THEMES) {
    const anchors = theme.groups.flatMap((group) => group.anchors);
    assert.equal(anchors.length, theme.anchorCount);
    assert.equal(new Set(anchors.map((anchor) => anchor.id)).size, anchors.length);
    assert.equal(new Set(anchors.map(({ x, y }) => x + ':' + y)).size, anchors.length);
    for (const anchor of anchors) {
      assert.ok(anchor.x >= 0 && anchor.x <= 1 && anchor.y >= 0 && anchor.y <= 1);
      assert.ok(Object.isFrozen(anchor));
    }
  }
});

test('manual and automatic anchor selection never overwrite an occupied slot', async () => {
  const { groveTheme, selectThemeAnchor } = await load();
  const theme = groveTheme('cosmos');
  const anchors = theme.groups.flatMap((group) => group.anchors);
  const occupied = [];
  for (const anchor of anchors) {
    assert.deepEqual(selectThemeAnchor(theme.id, occupied), anchor);
    assert.deepEqual(selectThemeAnchor(theme.id, occupied, anchor.id), anchor);
    occupied.push(anchor.id);
    assert.equal(selectThemeAnchor(theme.id, occupied, anchor.id), null);
  }
  assert.equal(selectThemeAnchor(theme.id, occupied), null);
  assert.equal(selectThemeAnchor(theme.id, ['unknown']), null);
  assert.equal(selectThemeAnchor(theme.id, [anchors[0].id, anchors[0].id]), null);
  assert.equal(selectThemeAnchor(theme.id, null), null);
  assert.equal(selectThemeAnchor('unknown', []), null);
  assert.equal(selectThemeAnchor(theme.id, [], 'unknown'), null);
});

test('equipment is presentation-only and depends on the stage and known species', async () => {
  const { themeAnimalEquipment } = await load();
  assert.equal(themeAnimalEquipment('cosmos', 'rabbit'), 'space-helmet');
  assert.equal(themeAnimalEquipment('sunken-ship', 'rabbit'), 'dive-helmet');
  assert.equal(themeAnimalEquipment('oilworks', 'squirrel'), 'hard-hat');
  assert.equal(themeAnimalEquipment('cosmos', 'sparrow'), 'space-helmet');
  assert.equal(themeAnimalEquipment('aquarium', 'anglerfish'), null);
  assert.equal(themeAnimalEquipment('cosmos', 'unknown'), null);
});

test('all 105 exhibits link to one reviewed fact and source; unknown keys fail closed', async () => {
  const { GROVE_THEMES, themeExhibitFact } = await load();
  const { GROVE_THEME_FACTS, lookupThemeFact } =
    await import('../../frontend/study/grove-theme-facts.mjs');
  const keys = new Set();
  const catalogKeys = new Set();
  assert.equal(GROVE_THEME_FACTS.length, 105);
  for (const row of GROVE_THEME_FACTS) {
    const key = row.themeId + ':' + row.exhibitId;
    assert.ok(!keys.has(key), key);
    keys.add(key);
    assert.ok(row.fact.length >= 10, key);
    assert.ok(row.source.publisher.length > 0, key);
    assert.equal(new URL(row.source.url).protocol, 'https:', key);
    assert.ok(Object.isFrozen(row) && Object.isFrozen(row.source));
  }
  for (const theme of GROVE_THEMES) {
    for (const exhibit of theme.exhibits) {
      const key = theme.id + ':' + exhibit.id;
      catalogKeys.add(key);
      const item = themeExhibitFact(theme.id, exhibit.id);
      const source = lookupThemeFact(theme.id, exhibit.id);
      assert.ok(item && source, key);
      assert.equal(item.fact, source.fact, key);
      assert.equal(item.source, source.source, key);
      if (theme.id === 'cosmos') assert.equal(item.source.publisher, 'NASA');
    }
  }
  assert.deepEqual(keys, catalogKeys);
  assert.equal(themeExhibitFact('cosmos', 'unknown'), null);
  assert.equal(themeExhibitFact('unknown', 'saturn'), null);
  assert.equal(lookupThemeFact('cosmos:saturn', ''), null);
  assert.equal(lookupThemeFact(null, 'saturn'), null);
});
