// Portrait order in assets/startup/observers.webp.
export const observers = {
  asto: { name: 'アスト', position: 0 },
  terra: { name: 'テラ', position: 20 },
  meteo: { name: 'メテオ', position: 40 },
  labo: { name: 'ラボ', position: 60 },
  rio: { name: 'リオ', position: 80 },
  infra: { name: 'インフラ', position: 100 },
};

// Each turn pairs the speaker and expression with the line they deliver.
export const conversations = [
  {
    id: 'cloud-gap',
    turns: [
      ['asto', 'curious', 'メテオ、観測を始めたいんだけど、雲の切れ間は来そう？'],
      [
        'meteo',
        'thinking',
        '雲の動きを見てからね。切れ間があっても、同じ場所にとどまるとは限らないよ。',
      ],
      ['asto', 'pleased', 'じゃあ、見たい星の方角を先に合わせておく。晴れ間が来たら教えて！'],
    ],
  },
  {
    id: 'rain-and-river',
    turns: [
      ['rio', 'curious', 'ここは雨がやんだよ。メテオ、上流のほうはどう？'],
      ['meteo', 'thinking', 'この窓からは分からないね。時刻をそろえて、上流の雨量を見てみよう。'],
      ['rio', 'pleased', 'うん。上流の雨が遅れて届くこともあるから、水位の推移も並べるね。'],
    ],
  },
  {
    id: 'small-shake',
    turns: [
      ['terra', 'thinking', 'インフラ、机が揺れた気がする。近くの観測点も確認しようか。'],
      [
        'infra',
        'curious',
        '手元の感覚だけでは場所も原因も決められないな。発表された震度を見よう。',
      ],
      ['terra', 'pleased', 'そうしよう。私は時刻を控えるね。観測点ごとの違いも見ておきたいな。'],
    ],
  },
  {
    id: 'bridge-mark',
    turns: [
      ['infra', 'curious', 'リオ、この橋脚の水位の跡、川の記録と突き合わせられるか？'],
      [
        'rio',
        'thinking',
        '水位計の場所と、高さを測る基準が分かればね。離れた地点だと同じ高さになるとは限らないよ。',
      ],
      ['infra', 'pleased', 'よし、まず現場図を開く。基準がそろったら同じ表にしよう。'],
    ],
  },
  {
    id: 'missing-reading',
    turns: [
      ['labo', 'curious', 'テラ、このグラフ、昨日のところだけ空いてるね。何があったんだろう？'],
      [
        'terra',
        'thinking',
        '値がない理由は、このグラフだけでは分からないね。観測の記録を見てみる。',
      ],
      ['labo', 'pleased', 'お願い！ じゃあ、分かるまでは空けたままにしておくね。'],
    ],
  },
  {
    id: 'window-fog',
    turns: [
      ['meteo', 'curious', 'インフラ、窓の観測室側が曇ってきたよ。ガラスの温度、測れる？'],
      [
        'infra',
        'thinking',
        '測れる。室温と湿度も頼む。ガラスの表面が露点以下なら結露が起こり得るな。',
      ],
      ['meteo', 'pleased', '了解。拭く前に測って、窓ぎわと部屋の奥も比べてみよう。'],
    ],
  },
  {
    id: 'long-shadow',
    turns: [
      ['asto', 'surprised', 'ラボ、同じ棒なのに、朝と昼で影の長さがこんなに違う！'],
      ['labo', 'curious', 'じゃあ、その二つを重ねてみよう。太陽が高かったのはどっち？'],
      ['asto', 'pleased', '影が短い方！ 明日は同じ場所、同じ時刻で印をつけてみるよ。'],
    ],
  },
  {
    id: 'muddy-water',
    turns: [
      ['rio', 'curious', 'テラ、雨のあと川が濁ったね。どの斜面から流れてきたんだろう。'],
      [
        'terra',
        'thinking',
        '色だけで出どころは決めにくいな。支流が合わさる前後の記録を見比べようか。',
      ],
      ['rio', 'pleased', 'それなら絞り込めそう。雨が降った場所も地図に重ねるね。'],
    ],
  },
  {
    id: 'warm-city',
    turns: [
      ['meteo', 'thinking', '街なかと郊外で夜の気温が違うね。地面の違いも気になるな。'],
      ['terra', 'curious', '舗装や緑地の分布を見ようか。測った高さと時刻はそろってる？'],
      ['meteo', 'pleased', '確認するね。条件の近い地点を選んでから、地図と重ねてみよう。'],
    ],
  },
  {
    id: 'good-notes',
    turns: [
      ['labo', 'curious', 'インフラ、次の観測当番に何を残せば、すぐ測り始められるかな？'],
      [
        'infra',
        'thinking',
        '測った場所、時刻、単位。それから機器の設定も。同じ手順で測れれば比べやすい。',
      ],
      ['labo', 'pleased', 'じゃあ一緒に見本を一つ作ろう。これなら次の当番も迷わないね。'],
    ],
  },
  {
    id: 'silent-meteor',
    rare: true,
    turns: [
      ['asto', 'surprised', '今の流星、見た？ ほんの一瞬だった！'],
      ['meteo', 'curious', '見えなかったよ。雲の切れ間はどのあたりだった？'],
      [
        'infra',
        'thinking',
        'まず時刻と方角をメモしよう。あとでほかの観測記録と照らし合わせられる。',
      ],
      ['asto', 'pleased', 'うん。次はメテオと同じ方を向いて待つよ。'],
    ],
  },
  {
    id: 'first-notebook',
    rare: true,
    turns: [
      ['labo', 'surprised', '観測室の奥から、みんなで使った最初のノートが出てきたよ！'],
      ['rio', 'curious', 'あ、私の字だ。「川が高い」って。どこで測ったかも書けばよかったな。'],
      ['terra', 'pleased', '次のページ、リオが地図を描き足してる。覚えてない？'],
      ['labo', 'pleased', 'その地図、今日の観測にも持っていこうよ。'],
    ],
  },
];
