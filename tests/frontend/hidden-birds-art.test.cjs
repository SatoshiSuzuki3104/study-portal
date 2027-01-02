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
    [1, 2, 3, 5, 6, 8, 10, 15],
  );
  for (const count of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 15, 16, 50]) {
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

test('weekly bird medals reset at Monday 04:00 JST and preserve earlier weeks', async () => {
  const { SPECIES, birdWeekStart, birdMedalWeeks, birdWeeklyAward } =
    await import('../../frontend/home/hidden-bird-art.mjs');
  const monday = Date.parse('2027-01-03T19:00:00Z');
  const previous = Date.parse('2026-12-27T19:00:00Z');
  const next = Date.parse('2027-01-10T19:00:00Z');
  assert.equal(birdWeekStart(monday - 1), previous);
  assert.equal(birdWeekStart(Date.parse('2027-01-04T00:00:00+09:00')), previous);
  assert.equal(birdWeekStart(Date.parse('2027-01-04T03:59:59.999+09:00')), previous);
  assert.equal(birdWeekStart(monday), monday);
  assert.equal(birdWeekStart(next - 1), monday);
  assert.equal(birdWeekStart(next), next);
  const rows = [
    { id: 'sun', species: 'woodcock', foundAt: monday - 1 },
    { id: 'mon', species: 'woodcock', foundAt: monday },
    { id: 'mon2', species: 'woodcock', foundAt: monday + 1 },
    { id: 'sun', species: 'woodcock', foundAt: monday },
    { id: 'later', species: 'woodcock', foundAt: next + 100 },
    { id: 'bad', species: 'woodcock', foundAt: NaN },
    ...Object.keys(SPECIES)
      .filter((species) => species !== 'woodcock')
      .map((species) => ({ id: species, species, foundAt: monday + 2 })),
  ];
  const snapshot = birdMedalWeeks(rows, monday + 1000);
  assert.deepEqual(
    snapshot.map((week) => week.start),
    [monday, previous],
  );
  assert.equal(snapshot[0].current, true);
  assert.equal(snapshot[0].end, next);
  assert.equal(snapshot[0].counts.woodcock, 2);
  assert.equal(snapshot[0].species.woodcock.earned.length, 2);
  assert.deepEqual(snapshot[0].earnedAt.woodcock, { first: monday, bronze: monday + 1 });
  assert.deepEqual(snapshot[1].earnedAt.woodcock, { first: monday - 1 });
  assert.equal(snapshot[0].allDiscovered, true);
  assert.equal(snapshot[1].counts.woodcock, 1);
  assert.equal(snapshot[1].allDiscovered, false);
  assert.deepEqual(birdMedalWeeks([...rows].reverse(), monday + 1000), snapshot);
  const rolled = birdMedalWeeks(rows, next);
  assert.equal(rolled[0].start, next);
  assert.equal(rolled[0].counts.woodcock, 0);
  assert.equal(rolled[0].allDiscovered, false);
  assert.equal(rolled[1].counts.woodcock, 2);
  assert.equal(rolled[1].allDiscovered, true);
  assert.equal(rolled[2].counts.woodcock, 1);
  const cleanRows = rows.filter((row) => row.id !== 'sun' || row.foundAt === monday - 1);
  assert.equal(birdWeeklyAward(cleanRows, 'sun').name, '初発見章');
  assert.equal(birdWeeklyAward(cleanRows, 'mon').name, '初発見章');
  assert.equal(birdWeeklyAward(cleanRows, 'mon2').name, '銅章');
  assert.equal(birdWeeklyAward(cleanRows, 'missing'), null);
});

test('ornate weekly medals trigger at their exact thresholds, including historical sightings', async () => {
  const { BIRD_MEDALS, birdMedalWeeks, birdWeeklyAward } =
    await import('../../frontend/home/hidden-bird-art.mjs');
  const monday = Date.parse('2027-01-03T19:00:00Z');
  const rows = Array.from({ length: 16 }, (_, index) => ({
    id: 'ornate-' + index,
    species: 'tit',
    foundAt: monday + index,
  }));
  for (const [index, row] of rows.entries()) {
    assert.deepEqual(
      birdWeeklyAward(rows, row.id),
      BIRD_MEDALS.find((medal) => medal.threshold === index + 1) ?? null,
    );
  }
  const nextWeek = birdMedalWeeks(rows, monday + 7 * 86400000);
  assert.equal(nextWeek[0].counts.tit, 0);
  assert.equal(nextWeek[0].species.tit.earned.length, 0);
  assert.deepEqual(nextWeek[1].species.tit.earned, BIRD_MEDALS);
  assert.deepEqual(nextWeek[0].earnedAt.tit, {});
  assert.deepEqual(nextWeek[1].earnedAt.tit, Object.fromEntries(
    BIRD_MEDALS.map(({ style, threshold }) => [style, monday + threshold - 1]),
  ));
  assert.equal(nextWeek[1].species.tit.next, null);
  assert.equal(birdMedalWeeks([...rows, rows[5]], monday + 1000)[0].counts.tit, 16);
});

test('licensed wildlife GIFs remain authentic local animated assets with matching digests', async () => {
  const { BIRD_GUIDE } = await import('../../frontend/home/hidden-bird-art.mjs');
  const fs = require('node:fs');
  const crypto = require('node:crypto');
  const path = require('node:path');
  const footageEntries = Object.entries(BIRD_GUIDE).filter(([, guide]) => guide.footage);
  assert.equal(footageEntries.length, 6);
  assert.equal(BIRD_GUIDE.tit.footage, undefined);
  for (const [id, { footage }] of footageEntries) {
    assert.equal(footage.file, id + '.gif');
    assert.match(footage.license, /^CC BY(?:-SA)? [234]\.0$/);
    assert.ok(footage.author && footage.caption);
    assert.equal(new URL(footage.source).hostname, 'commons.wikimedia.org');
    assert.equal(new URL(footage.licenseUrl).hostname, 'creativecommons.org');
    const bytes = fs.readFileSync(path.join(__dirname, '../../assets/bird-footage', footage.file));
    assert.equal(bytes.toString('ascii', 0, 6), 'GIF89a');
    assert.equal(bytes.readUInt16LE(6), footage.width);
    assert.equal(bytes.readUInt16LE(8), footage.height);
    assert.ok(bytes.includes(Buffer.from('NETSCAPE2.0')));
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), footage.sha256);
    assert.ok(bytes.length < 900000);
  }
});

