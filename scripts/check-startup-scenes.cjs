/* Standalone startup gallery data regression audit; run with Node.js. */
const fs = require('node:fs');
const path = require('node:path');

function verify(source) {
  const check = (ok, message) => {
    if (!ok) throw new Error(message);
  };
  const end = source.indexOf('  const storageKey = ');
  check(end > 0, 'Missing startup data boundary');
  const doc = {
    getElementById: () => ({
      querySelector: (selector) => (selector === '.nx-launch-art' ? null : {}),
    }),
  };
  const read = new Function(
    'document',
    source.slice(0, end).replace('(function startupArt', 'return (function startupArt') +
      '\nreturn {rows,facts,appliedFacts,appliedNoteCount,selectTheme,rareIds,probabilities,observerPosition};\n})(document,()=>0.5);',
  );
  const data = read(doc);
  const { rows, facts, appliedFacts, appliedNoteCount, selectTheme, rareIds, probabilities } = data;
  check(rows.length >= 105, 'Startup collection regressed below 105');
  check(rows.length === facts.length && appliedFacts.length === 20, 'Metadata count');
  check(appliedNoteCount === 10, 'Existing applied note ID range');
  for (const build of appliedFacts) {
    const notes = build();
    check(notes.length === appliedNoteCount, 'Applied notes per legacy scene');
    check(
      notes.every((note) => note.length === 6 && note.every(Boolean)),
      'Applied note fields',
    );
  }
  check(new Set(rareIds).size === rareIds.length, 'Duplicate rare IDs');
  check(rareIds.length === probabilities.length, 'Rare probability labels');
  const midnight = Date.parse('2026-12-14T00:00:00+09:00');
  const positions = Array.from({ length: 6 }, (_, day) =>
    data.observerPosition(midnight + day * 86400000),
  );
  check(positions.join() === '100,0,20,40,60,80', 'Daily observer atlas order');
  check(data.observerPosition(midnight - 1) === 80, 'Observer changes at JST midnight');
  const ids = new Set();
  const titles = new Set();
  const staticScenes = [];
  let references = 0;
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    check(!titles.has(row[1]), 'Duplicate theme title: ' + row[1]);
    titles.add(row[1]);
    check(facts[i].length === 2, 'Concept notes missing: ' + i);
    const svg = row[4]();
    if (row[1] === '層流の速度分布') {
      const durations = [...svg.matchAll(/animation-duration:([\d.]+)s/g)].map((match) =>
        Number(match[1]),
      );
      check(durations.length === 9, 'Laminar flow must show nine moving traces');
      check(
        durations.every((duration, index) => duration === durations[8 - index]),
        'Laminar flow velocity must be symmetric',
      );
      check(
        durations[4] > 0 && durations.slice(0, 4).every((value, i) => value > durations[i + 1]),
        'Laminar flow must be fastest at the center',
      );
    }
    check(!/\b(?:NaN|Infinity|undefined)\b/.test(svg), 'Invalid numeric output: ' + i);
    check(!/<(?:script|image|foreignObject)\b/i.test(svg), 'Unexpected SVG resource: ' + i);
    const localIds = [...svg.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
    for (const id of localIds) {
      check(!ids.has(id), 'Duplicate SVG ID: ' + id);
      ids.add(id);
    }
    for (const match of svg.matchAll(/url\(#([^)]+)\)/g)) {
      check(localIds.includes(match[1]), 'Unresolved local reference: ' + match[1]);
      references += 1;
    }
    if (!/class="nx-ob-/.test(svg)) staticScenes.push(i);
    for (const match of svg.matchAll(/class="(nx-ob-[^"]+)"/g)) {
      check(
        source.includes('.' + match[1] + '{') || source.includes('.' + match[1] + ' {'),
        'Missing motion CSS: ' + match[1],
      );
    }
    check(/class="nx-ob-/.test(svg), 'Scene has no motion class: ' + i);
  }
  const counts = Array(rows.length).fill(0);
  for (let i = 0; i < 100000; i += 1) {
    const selected = selectTheme((i + 0.5) / 100000);
    check(Number.isInteger(selected) && selected >= 0 && selected < rows.length, 'Invalid draw');
    counts[selected] += 1;
  }
  check(
    counts.every((count) => count > 0),
    'Unreachable theme',
  );
  const rare = rareIds.reduce((sum, id) => sum + counts[id], 0);
  check(rare === 6000, 'Rare total must be 6%');
  rareIds.forEach((id, index) => {
    check(counts[id] === Math.round(parseFloat(probabilities[index]) * 1000), 'Rare rate mismatch');
  });
  return { themes: rows.length, ids: ids.size, references, draws: 100000, rare, staticScenes };
}

const source = fs.readFileSync(path.join(__dirname, '..', 'nexus-startup-art.js'), 'utf8');
console.log(JSON.stringify(verify(source), null, 2));
