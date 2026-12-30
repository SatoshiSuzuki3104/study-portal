// Frozen git log --format='%cs' and git rev-list --merges --count 0883719a.
// Dates follow the committer date, including histories joined by merges.
const DAYS = [
  [16, '84780070', 'Study Portal 2.5 初回公開'],
  [13, '05bd4ce3', '論文・演習と端末保存'],
  [124, 'd6db05dc', '世界観測と学習日記'],
  [1010, 'b24698b4', '大阪の気象極値を補正'],
  [818, 'df1a3eb6', '世界観測百科の教材仕様を統一'],
  [339, 'aaad5576', '観測の出典と品質を色分け'],
  [75, '1609f640', '観測カタログの描画を遅延'],
  [44, '7ae9a85a', '復元処理の分離テスト'],
  [100, '0259bbd1', '地震情報の改訂履歴を監査'],
  [294, 'd5270da5', '世界観測カードを修正'],
  [50, 'ec33f20f', 'PWAのキャッシュと参照バージョンを統一'],
  [83, 'dbb754da', 'チャット教材のHTML表示に対応'],
  [7, 'c2509442', 'ブラウザ間で教材の表示寸法を比較'],
  [0, '', 'コミットなし'],
  [0, '', 'コミットなし'],
  [0, '', 'コミットなし'],
  [2, '928f5c22', '学習教材の参考画像の枚数を検査'],
  [85, '71239e63', '世界銀行の観測データのヘッダーに対応'],
  [58, '57aee1d4', 'スクショから選択肢別の解説付き問題を生成'],
  [29, '5aebd5e1', '論文探求に4色のキーワード検索を追加'],
  [3, '91be0ee1', '論文の根拠表示をブラウザで検証'],
  [57, '09619fff', '資格の一問一答を難易度別に拡充'],
  [40, 'abbe50d6', 'COSMOSの26テーマに研究機関の図を案内'],
  [29, '0fc23613', 'カードCSVの読み込み量を制限'],
  [37, 'b17b2c60', '復習カードから同じ大問の過去問を開く'],
  [28, 'be54a609', 'JIHSの収集処理をオフラインで検証'],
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
    return Response.json({ owner, days: DAYS, merges: 1186, revision: '0883719a' }, { headers });
  } catch {
    return deny();
  }
});
