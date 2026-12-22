// Frozen git log --format='%cs' and git rev-list --merges --count f40bb900.
// Dates follow the committer date, including histories joined by merges.
const DAYS = [
  [16, '84780070', 'Study Portal 2.5 初回公開'],
  [13, '05bd4ce3', '論文・演習と端末保存'],
  [124, 'd6db05dc', '世界観測と学習日記'],
  [923, 'b24698b4', '大阪の気象極値を補正'],
  [692, 'df1a3eb6', '世界観測百科の教材仕様を統一'],
  [330, 'aaad5576', '観測の出典と品質を色分け'],
  [75, '1609f640', '観測カタログの描画を遅延'],
  [42, '7ae9a85a', '復元処理の分離テスト'],
  [94, '0259bbd1', '地震情報の改訂履歴を監査'],
  [165, 'd5270da5', '世界観測カードを修正'],
];

const ORIGIN = 'https://satoshisuzuki3104.github.io';
const headers = {
  'Access-Control-Allow-Origin': ORIGIN,
  'Access-Control-Allow-Headers': 'authorization, apikey',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Cache-Control': 'no-store',
  Vary: 'Origin',
};

Deno.serve(async (req) => {
  const deny = () => new Response(null, { status: 403, headers });
  if (req.headers.get('origin') !== ORIGIN) return deny();
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  const owner = Deno.env.get('NEXUS_AI_OWNER_ID');
  const url = Deno.env.get('SUPABASE_URL');
  const apikey = Deno.env.get('SUPABASE_ANON_KEY');
  const auth = req.headers.get('authorization');
  if (req.method !== 'GET' || !owner || !url || !apikey || !auth?.startsWith('Bearer ')) {
    return deny();
  }
  try {
    const user = await fetch(url + '/auth/v1/user', {
      headers: { apikey, Authorization: auth },
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (!user.ok || (await user.json()).id !== owner) return deny();
    return Response.json({ owner, days: DAYS }, { headers });
  } catch {
    return deny();
  }
});
