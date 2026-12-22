export const EDITORIAL_LAW = '409M50000400052';
export const ELECTRIC_ACT_LAW = '339AC0000000170';

import { ELECTRIC_ACT_LESSONS } from './editorial-electric-act.mjs';
import { EXTRA_EDITORIAL_LESSONS } from './editorial-extra.mjs';
import { RAIL_AND_SAFETY_LESSONS } from './editorial-rail-safety.mjs';
import { LINE_AND_PRESSURE_LESSONS } from './editorial-line-pressure.mjs';
import { DEFINITIONS_AND_RESTRICTIONS_LESSONS } from './editorial-definitions-restrictions.mjs';
import { MONITORING_AND_WIRING_LESSONS } from './editorial-monitoring-wiring.mjs';

export const EDITORIAL_LESSONS = {
  ...EXTRA_EDITORIAL_LESSONS,
  ...RAIL_AND_SAFETY_LESSONS,
  ...LINE_AND_PRESSURE_LESSONS,
  ...DEFINITIONS_AND_RESTRICTIONS_LESSONS,
  ...MONITORING_AND_WIRING_LESSONS,
  10: {
    openingQuestion: '異常時に金属外箱の電位が上がるのはなぜか。',
    discovery: '接地等は、異常時の危険電位と高電圧侵入による被害を抑える保安措置である。',
    narrative:
      '機器外箱は通常、充電部から絶縁されています。絶縁が劣化し故障電流が流れると、外箱と周囲の大地との間に電位差が生じることがあります。必要箇所に接地その他の適切な措置を施す理由は、このような異常時の人体危害・物件損傷を防ぐためです。接地によって危険が自動的にゼロになるわけではなく、故障電流と保護装置の協調が必要です。',
    principle:
      '単純化した接地電位上昇は V = IR。故障電流や接地系統の構成によって実際の接触電圧は変化する。',
    diagram: {
      title: '故障から危害防止へ',
      type: 'flow',
      items: [
        ['絶縁故障', '異常電流'],
        ['接地等の措置', '危険電位を抑制'],
        ['保護との協調', '危害を防止'],
      ],
      caption: '概念図。接地方式・故障回路を省略している。結線図ではない。',
    },
    keywords: ['接地', '危険電位', '高電圧侵入'],
    referenceRevision: '409M50000400052_20230320_504M60000400096',
    referenceArticleSha256: 'f4c94af454cbcad1e90054cd7fd60d5949bb8c0f5e1f46408d672ec08a65c5d9',
  },
  11: {
    openingQuestion: '接地極があっても、安全な接地とは限らないのはなぜか。',
    discovery: '接地の性能は接地極だけでなく、電流が大地へ安全かつ確実に通じる経路全体で決まる。',
    narrative:
      '例えば外箱と接地極を結ぶ導体が断線したり、端子が腐食したりすると、接地極が地中に存在していても電流の経路は確保できません。第11条はその経路が安全かつ確実であることを求めています。接地導体、接続部、接地極を一つの系として捉えると、第10条の必要性の規定と第11条の方法の規定を区別できます。',
    principle:
      '導体の連続性・電流耐量・接続部と大地への経路を確認する。具体的な抵抗値等は対応する解釈の条件で確認する。',
    diagram: {
      title: '接地経路の連続性',
      type: 'flow',
      items: [
        ['機器外箱等', '保護対象'],
        ['接地導体・端子', '連続性を確保'],
        ['接地極・大地', '安全確実な経路'],
      ],
      caption: '概念図。接地種別・実際の帰路・保護装置は省略している。',
    },
    keywords: ['安全かつ確実', '接地導体', '接地極'],
    referenceRevision: '409M50000400052_20230320_504M60000400096',
    referenceArticleSha256: '377e2fbe24683ed8c8fca9eb34aed7c862fcff660871eb10a57c1e7836b31711',
  },
  14: {
    openingQuestion: '電流が2倍になったとき、なぜ電線の焼損リスクは急増するのか。',
    discovery:
      '抵抗一定なら電流が2倍で発熱は4倍になる。過電流保護は熱的損傷を防ぐために必要である。',
    narrative:
      '電線に電流が流れると抵抗によって熱が生まれます。負荷が大きくなったり短絡が発生したりして電流が増えれば、発熱は急激に増加します。第14条は必要箇所に過電流遮断器を設けることを要求します。遮断器が存在することだけでなく、電線の許容電流や時間電流特性、想定短絡電流に対する遮断容量などの協調が重要です。',
    principle:
      'P = I²R。抵抗を一定とした比較では、電流比1・2・3に対する発熱比は1・4・9。短絡時の熱的影響は電流の二乗の時間積分にも関係する。',
    diagram: {
      title: '電流増加と発熱の関係',
      type: 'bar',
      items: [
        ['1倍', 1],
        ['2倍', 4],
        ['3倍', 9],
      ],
      caption: '自作の理論図。抵抗一定、発熱量を規格化。実測値・遮断器動作曲線・法定値ではない。',
    },
    keywords: ['過電流', '発熱', '遮断容量', '協調'],
    referenceRevision: '409M50000400052_20230320_504M60000400096',
    referenceArticleSha256: 'b68cb1d6c70f51b37e3569e42bb074b39f7733f92e4bd916d6faee1acd76d1cd',
  },
  15: {
    openingQuestion: '過電流遮断器だけでは地絡を検出できないことがあるのはなぜか。',
    discovery: '地絡保護では、電流の大きさだけでなく正常な経路から流出する電流にも着目する。',
    narrative:
      '正常な往復電流のベクトル和は理想的にはゼロです。一部が大地など別の経路へ流出すれば、その和はゼロではなくなります。零相変流器はこの差を検出する仕組みの一つです。地絡電流は接地方式や回路条件に依存するため、過電流遮断器だけで全ての地絡を検出できるとは限りません。第15条は地絡遮断器その他の適切な措置を求めます。',
    principle:
      '単純な単相モデルの往復電流が10 Aと9 Aなら差は1 A。実際の交流回路ではベクトル和を考える。',
    diagram: {
      title: '往復電流の差を検出する',
      type: 'flow',
      items: [
        ['往路 10 A', '説明用仮定'],
        ['復路 9 A', '別経路への流出'],
        ['差 1 A', '検出量の例'],
      ],
      caption: '理想化した単相モデル。数値は動作設定値や法定値ではない。',
    },
    keywords: ['地絡', '零相変流器', 'ベクトル和'],
    referenceRevision: '409M50000400052_20230320_504M60000400096',
    referenceArticleSha256: 'e7d26ee4746786169331287649678c4a2011c7c40330cfef7baffe404a8a41dc',
  },
  22: {
    openingQuestion: '最大供給電流が100 Aなら、漏えい電流の上限はいくらか。',
    discovery: '低圧電線路では最大供給電流の1/2000という比で漏えい電流を評価する。',
    narrative:
      '第22条の対象は低圧電線路中の絶縁部分です。使用電圧に対する漏えい電流が最大供給電流の1/2000を超えない絶縁抵抗を求めます。例えば最大供給電流を100 Aと仮定すれば、100を2000で割った0.05 A、すなわち50 mAとなります。第58条の需要場所における絶縁抵抗値とは対象が異なります。',
    principle:
      'I漏 ≤ I最大/2000。抵抗性モデルなら R ≥ 2000V/I最大。交流の実設備では測定条件等を別途確認する。',
    diagram: {
      title: '最大供給電流から漏えい上限へ',
      type: 'flow',
      items: [
        ['100 A', '最大供給電流'],
        ['÷ 2000', '法定の比'],
        ['50 mA', '漏えい上限の例'],
      ],
      caption: '最大供給電流100 Aを仮定した算例。特定設備の判定結果ではない。',
    },
    keywords: ['低圧電線路', '1/2000', '第58条'],
    referenceRevision: '409M50000400052_20230320_504M60000400096',
    referenceArticleSha256: 'f38c45a9b7586aa89a26f1960bb4119578648857966e503c3f24bbef299f3f27',
  },
  49: {
    openingQuestion: '避雷器は過電流遮断器と何が違うのか。',
    discovery: '避雷器は雷などの異常電圧を制限し、保護対象機器の絶縁を守る。',
    narrative:
      '架空線路から雷サージが侵入すると、通常の使用電圧を大きく超える電圧が機器に加わることがあります。避雷器は異常電圧を制限する保護装置で、遮断器のように通常の過電流保護を目的とする装置ではありません。第49条は列挙された施設箇所又はその近接箇所で、避雷器その他の適切な措置を求めています。',
    principle: '絶縁協調では機器の耐電圧と保護装置の制限電圧の関係、接続導体等の影響を考える。',
    diagram: {
      title: '雷サージに対する保護',
      type: 'flow',
      items: [
        ['雷サージ', '異常電圧'],
        ['避雷器等', '電圧を制限'],
        ['保護対象機器', '絶縁損壊を防ぐ'],
      ],
      caption: '保護の概念図。実際の避雷器は回路に並列に接続される。図は結線図ではない。',
    },
    keywords: ['雷サージ', '絶縁協調', '避雷器'],
    referenceRevision: '409M50000400052_20230320_504M60000400096',
    referenceArticleSha256: '7e96a88f78df6f63da44838bf3e5088263e551ef23ce5df3355425f79261cdb2',
  },
  58: {
    openingQuestion: '同じ低圧でも絶縁抵抗の基準値が違うのはなぜか。',
    discovery: '使用電圧300 V以下では対地電圧150 Vを境界にし、300 V超では別の基準を適用する。',
    narrative:
      '需要場所の低圧電路は、開閉器又は過電流遮断器で区切ることができる電路ごとに、線間及び対地間の絶縁抵抗を確保します。まず使用電圧が300 Vを超えるかを判断し、300 V以下なら対地電圧150 V以下かどうかを確認します。対地電圧の定義は接地式と非接地式で異なるため、単に機器の定格電圧だけで判定しないことが大切です。',
    principle:
      '条文の表は区分ごとの最小抵抗値を定める。第22条の最大供給電流に対する漏えい電流比とは異なる。',
    diagram: {
      title: '第58条の絶縁抵抗基準',
      type: 'compare',
      items: [
        ['300 V以下', '対地150 V以下', '0.1 MΩ以上'],
        ['300 V以下', 'その他', '0.2 MΩ以上'],
        ['300 V超', '—', '0.4 MΩ以上'],
      ],
      caption: '電技省令第58条の表を学習用に再構成。適用対象と対地電圧の定義は原文を確認する。',
    },
    keywords: ['使用電圧', '対地電圧', '絶縁抵抗', '第22条'],
    referenceRevision: '409M50000400052_20230320_504M60000400096',
    referenceArticleSha256: '38d2b5c2fb6371a062dc8e6bbdda19a6168622c045ac4a49933b8c3a4378e54b',
  },
};

export function editorialFor(lawId, article) {
  const lessons =
    lawId === EDITORIAL_LAW
      ? EDITORIAL_LESSONS
      : lawId === ELECTRIC_ACT_LAW
        ? ELECTRIC_ACT_LESSONS
        : null;
  const entry = lessons?.[article.number];
  if (!entry || entry.referenceRevision !== article.referenceRevision) return null;
  if (entry.referenceArticleSha256 !== article.referenceArticleSha256) return null;
  return entry;
}
