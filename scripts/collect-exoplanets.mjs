// NASA PSCompPars export. Node 22; no dependencies or credentials.
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';

const endpoint = 'https://exoplanetarchive.ipac.caltech.edu/TAP/sync';
const fields = [
  'pl_name',
  'hostname',
  'disc_year',
  'discoverymethod',
  'pl_rade',
  'pl_orbper',
  'sy_dist',
  'pl_bmasse',
  'pl_bmassprov',
  'pl_eqt',
];
const query = 'select ' + fields.join(',') + ' from pscomppars order by pl_name';
function urlFor(query) {
  return endpoint + '?' + new URLSearchParams({ query, format: 'json' });
}
function validateSnapshot(rows, expected) {
  if (!Number.isInteger(expected) || expected < 1000 || expected > 20000)
    throw new Error('Unexpected official count');
  if (!Array.isArray(rows) || rows.length !== expected)
    throw new Error('Incomplete archive: row count differs');
  const names = new Set();
  for (const row of rows) {
    if (!row || fields.some((field) => !Object.hasOwn(row, field)))
      throw new Error('Missing official column');
    if (
      typeof row.pl_name !== 'string' ||
      !row.pl_name.trim() ||
      row.pl_name.length > 160 ||
      names.has(row.pl_name) ||
      /^(Mercury|Venus|Earth|Mars|Jupiter|Saturn|Uranus|Neptune)$/i.test(row.pl_name.trim())
    )
      throw new Error('Invalid or duplicate planet name');
    names.add(row.pl_name);
    for (const field of ['hostname', 'discoverymethod', 'pl_bmassprov']) {
      if (row[field] !== null && (typeof row[field] !== 'string' || row[field].length > 200))
        throw new Error('Invalid text column: ' + field);
    }
    for (const field of ['disc_year', 'pl_rade', 'pl_orbper', 'sy_dist', 'pl_bmasse', 'pl_eqt']) {
      if (row[field] !== null && (typeof row[field] !== 'number' || !Number.isFinite(row[field])))
        throw new Error('Invalid numeric column: ' + field);
    }
  }
  return rows;
}

async function fetchRows(query) {
  const response = await fetch(urlFor(query), {
    signal: AbortSignal.timeout(90000),
    redirect: 'error',
  });
  if (!response.ok) throw new Error('NASA HTTP ' + response.status);
  const body = await response.text();
  if (Buffer.byteLength(body) > 20000000) throw new Error('Response too large');
  return JSON.parse(body);
}

async function officialCount() {
  const data = await fetchRows('select count(pl_name) as planet_count from pscomppars');
  const count = data?.[0]?.planet_count;
  if (!Number.isInteger(count)) throw new Error('Missing official count');
  return count;
}

function selfTest() {
  const sample = Array.from({ length: 6476 }, (_, i) => ({
    pl_name: 'Fixture ' + i + ' b',
    hostname: 'Fixture ' + i,
    disc_year: 2020,
    discoverymethod: 'Transit',
    pl_rade: null,
    pl_orbper: 3.5,
    sy_dist: null,
    pl_bmasse: null,
    pl_bmassprov: null,
    pl_eqt: null,
  }));
  validateSnapshot(sample, 6476);
  const invalid = [
    [sample.slice(1), 6476],
    [[...sample.slice(0, -1), sample[0]], 6476],
    [[{ ...sample[0], pl_name: 'Earth' }, ...sample.slice(1)], 6476],
    [[{ ...sample[0], pl_rade: 'unknown' }, ...sample.slice(1)], 6476],
    [[{ ...sample[0], pl_eqt: Infinity }, ...sample.slice(1)], 6476],
    [
      [
        Object.fromEntries(Object.entries(sample[0]).filter(([k]) => k !== 'pl_eqt')),
        ...sample.slice(1),
      ],
      6476,
    ],
    [sample, 999],
    [sample, 20001],
    [null, 6476],
  ];
  for (const [data, count] of invalid) {
    let failed = false;
    try {
      validateSnapshot(data, count);
    } catch {
      failed = true;
    }
    if (!failed) throw new Error('Invalid fixture accepted');
  }
  return 10;
}

if (process.argv.includes('--self-test')) {
  console.log(selfTest() + '/10 snapshot validation tests passed (synthetic data only)');
} else {
  const startedAt = new Date().toISOString();
  const before = await officialCount();
  const rows = validateSnapshot(await fetchRows(query), before);
  const after = await officialCount();
  if (before !== after) throw new Error('NASA count changed during export; rerun later');
  const json = JSON.stringify(rows) + '\n';
  const manifest = {
    source: endpoint,
    table: 'pscomppars',
    query,
    startedAt,
    retrievedAt: new Date().toISOString(),
    count: rows.length,
    sha256: createHash('sha256').update(json).digest('hex'),
    reference: 'https://exoplanetarchive.ipac.caltech.edu/docs/API_TD_columns.html',
    caveat:
      'Composite parameters can originate from different publications; null means no value supplied.',
  };
  await mkdir('exoplanet-export', { recursive: true });
  await writeFile('exoplanet-export/nasa-confirmed-planets.json', json);
  await writeFile('exoplanet-export/manifest.json', JSON.stringify(manifest, null, 2) + '\n');
  console.log(JSON.stringify(manifest));
}
