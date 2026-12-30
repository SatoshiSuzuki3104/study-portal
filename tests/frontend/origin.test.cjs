const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('ORIGIN only serves a Supabase-verified owner and does not call AI or the database', async () => {
  const env = {
    SUPABASE_URL: 'https://fixture.test',
    SUPABASE_ANON_KEY: 'fixture',
    NEXUS_AI_OWNER_ID: 'creator',
  };
  let handle;
  const calls = [];
  const source = fs.readFileSync('supabase/functions/nexus-origin/index.ts', 'utf8');
  vm.runInNewContext(source, {
    Deno: {
      serve: (fn) => {
        handle = fn;
      },
      env: { get: (key) => env[key] },
    },
    Response,
    AbortSignal,
    fetch: async (url, options) => {
      calls.push(url);
      const token = options.headers.Authorization;
      if (token === 'Bearer offline') throw Error('synthetic network failure');
      return Response.json(
        { id: token.slice(7) },
        { status: token === 'Bearer expired' ? 401 : 200 },
      );
    },
  });
  const request = (id, origin = 'https://satoshisuzuki3104.github.io') =>
    handle(
      new Request('https://fixture.test', { headers: { origin, authorization: 'Bearer ' + id } }),
    );
  assert.equal((await request('creator', 'https://other.test')).status, 403);
  for (const id of ['other', 'expired', 'offline']) assert.equal((await request(id)).status, 403);
  const allowed = await request('creator');
  assert.equal(allowed.headers.get('cache-control'), 'no-store');
  const archive = await allowed.json();
  assert.equal(archive.owner, 'creator');
  assert.equal(
    archive.days.reduce((sum, [count]) => sum + count, 0),
    3341,
  );
  assert.equal(archive.days.length, 26);
  assert.equal(archive.merges, 1186);
  assert.equal(archive.revision, '0883719a');
  assert.deepEqual(
    archive.days.slice(13, 16).map(([count]) => count),
    [0, 0, 0],
  );
  const { originHistory } = await import('../../frontend/origin/archive.mjs');
  const legacy = [16, 13, 124, 923, 692, 330, 75, 42, 94, 165].map((count, i) => [
    count,
    ...archive.days[i].slice(1),
  ]);
  const { days, merges, revision } = archive;
  assert.deepEqual(originHistory(legacy), { days, merges, revision });
  assert.equal(originHistory(days, archive).days, days);
  assert.equal(originHistory(legacy, { revision: 'future' }).days, legacy);
  assert.equal(originHistory(legacy.slice(1)).days.length, 9);
  delete env.NEXUS_AI_OWNER_ID;
  assert.equal((await request('creator')).status, 403);
  assert.deepEqual(calls, Array(4).fill('https://fixture.test/auth/v1/user'));
});

test('ORIGIN counts every commit across years and rejects duplicate or missing revisions', async () => {
  const { summarizeHistory } = await import('../../frontend/origin/archive.mjs');
  const revision = 'a'.repeat(40);
  const days = [
    ['2026-12-31', [['b'.repeat(40), 'initial', false]]],
    ['2027-01-01', []],
    ['2027-01-02', [[revision, 'merge', true]]],
  ];
  assert.deepEqual(summarizeHistory({ revision, days }), { total: 2, merges: 1 });
  assert.throws(() => summarizeHistory({ revision, days: days.slice(0, 1) }));
  assert.throws(() => summarizeHistory({ revision, days: [...days, days[2]] }));
});

test('ORIGIN accepts Japanese notes alongside legacy entries and rejects malformed notes', async () => {
  const { summarizeHistory } = await import('../../frontend/origin/archive.mjs');
  const revision = 'c'.repeat(40);
  const row = [revision, 'Add files via upload', false, '日記の画面を更新。'];
  const data = { revision, days: [['2026-12-30', [row]]] };
  assert.equal(summarizeHistory(data).total, 1);
  row[3] = {};
  assert.throws(() => summarizeHistory(data));
});
