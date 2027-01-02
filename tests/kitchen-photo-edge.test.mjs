// deno test --node-modules-dir=none --allow-read=assets/grove-kitchen/recipe_001.jpg tests/kitchen-photo-edge.test.mjs
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';

Deno.test('owner authentication precedes JPEG decoding and quota reservation', async () => {
  const photo = await Deno.readFile('assets/grove-kitchen/recipe_001.jpg');
  const original = { serve: Deno.serve, get: Deno.env.get, fetch: globalThis.fetch };
  const calls = [];
  let handler;
  try {
    Deno.serve = (fn) => {
      handler = fn;
    };
    Deno.env.get = (name) => (name === 'SUPABASE_URL' ? 'https://fixture.invalid' : '1');
    globalThis.fetch = async (url) => {
      calls.push(new URL(url).pathname);
      if (url.endsWith('/user')) return Response.json({ id: '1' });
      if (url.endsWith('/nexus_ai_reserve_attempt')) return Response.json(false);
      throw Error('unexpected provider request');
    };
    await import('../supabase/functions/nexus-ai-insight/index.ts');
    async function send(image, auth = true) {
      calls.length = 0;
      const headers = {
        origin: 'https://satoshisuzuki3104.github.io',
        'content-type': 'application/json',
      };
      if (auth) headers.authorization = 'Bearer fixture';
      const body = JSON.stringify({
        profile: 'kitchen_photo',
        recipeId: 'recipe_001',
        recipeName: '料理',
        image,
      });
      const response = await handler(
        new Request('https://fixture.invalid/', { method: 'POST', headers, body }),
      );
      return response.status;
    }
    const jpeg = Buffer.from(photo).toString('base64');
    assert.equal(await send(jpeg, false), 401);
    assert.deepEqual(calls, []);
    const scan = photo.findIndex((v, i) => v === 255 && photo[i + 1] === 218);
    assert.ok(scan > 0);
    const corrupt = Buffer.from(photo);
    corrupt[scan + 4] = 255; // Impossible scan component count.
    const truncated = Buffer.concat([photo.subarray(0, scan + 20), Buffer.from([255, 217])]);
    for (const image of [
      '/9j/AAAA',
      jpeg.slice(0, -4),
      corrupt.toString('base64'),
      truncated.toString('base64'),
    ]) {
      assert.equal(await send(image), 400);
      assert.deepEqual(calls, ['/auth/v1/user']);
    }
    assert.equal(await send(jpeg), 429);
    assert.deepEqual(calls, ['/auth/v1/user', '/rest/v1/rpc/nexus_ai_reserve_attempt']);
  } finally {
    Deno.serve = original.serve;
    Deno.env.get = original.get;
    globalThis.fetch = original.fetch;
  }
});
