const KM_PER_LIGHT_YEAR = 9_460_730_472_580.8;
const PLANET_FACTS = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/';
const PLANET_FACTS_NOTES = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/planetfact_notes.html';

const NASA_MEDIA = 'https://www.nasa.gov/nasa-brand-center/images-and-media/';

export const topics = [
  {
    id: 'COS-08-001',
    cat: 7,
    evidence: '観測データから再構成した重力流域・モデル依存',
    ja: 'ラニアケア超銀河団',
    en: 'Laniakea Supercluster',
    kind: '重力流域',
    body: '2014年の研究では、平均的な宇宙膨張などを取り除いた銀河の速度場から、共通の流域を定義した。全体が重力で束縛されているとは限らない。',
    scale: 521849600,
    measure: '原著の代表直径 約160 Mpc',
    extra: '原著推定質量 約10¹⁷太陽質量',
    refs: [
      'https://www.nature.com/articles/nature13674',
      'https://www.nature.com/articles/s41550-024-02370-0',
    ],
    lessons: [
      [
        '導入',
        'ラニアケアは銀河が多数分布する領域で、銀河の固有運動から推定した流域です。惑星や単独の銀河ではありません。',
      ],
      [
        '基本',
        '銀河の距離と視線速度を比較して宇宙膨張の寄与を除き、固有速度を推定します。水系の分水界に似た発想で流域境界を調べます。',
      ],
      [
        '専門',
        '近傍・低赤方偏移の近似では vpec ≈ vobs − H0 × d。速度は km/s、H0 は km/s/Mpc、d は Mpc。距離推定の誤差や基準系に注意します。仮想例：H0=70、d=50、vobs=3800 なら vpec≈+300 km/s。',
      ],
      [
        '研究',
        '2014年の流域定義では代表規模約160 Mpc、質量約10¹⁷太陽質量。2024年のCosmicflows-4解析では、より大きなシャプレー流域への所属がわずかに優勢です。確定した階層でも全体の重力束縛の証明でもありません。',
      ],
    ],
    questions: [
      [
        'ラニアケアの分類は？',
        ['単一の恒星', '銀河の重力流域', '太陽系外惑星'],
        1,
        '銀河の固有速度場から定義した流域です。',
      ],
      [
        'H0=70、d=50 Mpc、vobs=3800 km/s の仮想例で固有速度は？',
        ['−300 km/s', '3500 km/s', '+300 km/s'],
        2,
        '3800−70×50=300 km/s。低赤方偏移の近似です。',
      ],
      [
        'シャプレーとの所属関係は？',
        ['2024年に確定', '研究上の確率的な可能性', '関係がないと確定'],
        1,
        '2024年論文はわずかな確率的優勢を報告しています。',
      ],
    ],
    media: {
      label: '観測データに基づく速度場再構成図',
      credit: 'Tully et al. (2014)',
      source: 'https://www.nature.com/articles/nature13674',
    },
  },
  {
    id: 'COS-09-001',
    cat: 8,
    evidence: '銀河の運動から推定する質量集中',
    ja: 'グレート・アトラクター',
    lessons: [
      [
        '観測と考察',
        '銀河の赤方偏移を速度に換算し、別の方法で測った距離から膨張による成分を見積もります。差が固有速度の手掛かりです。',
      ],
    ],
    questions: [
      [
        '遠ざかる銀河でも、膨張だけの場合より後退が遅ければ？',
        ['こちら向きの固有速度があり得る', '必ずこちらへ接近している'],
        0,
        '後退速度全体が正でも、膨張分を引いた値は負になり得ます。',
      ],
    ],
    en: 'Great Attractor',
    kind: '重力流の収束領域',
    body: '近傍銀河の固有運動を説明する質量集中領域。単一の天体やブラックホールではない。',
    media: {
      label: '図1｜橙色がグレート・アトラクター領域。黒線は再構成した速度場の流線',
      credit: 'Tully et al. (2014)',
      source: 'https://arxiv.org/pdf/1409.0880#page=6',
    },
    refs: [
      'https://www.nature.com/articles/nature13674',
      'https://www.nature.com/articles/s41550-024-02370-0',
    ],
  },
  {
    id: 'COS-06-001',
    cat: 5,
    evidence: '観測・測定に基づく解説',
    ja: '天の川銀河',
    lessons: [
      ['観測と考察', '直径を約10万光年としたとき、光が円盤を端から端まで横切る時間を考えます。'],
    ],
    questions: [
      [
        '銀河の変化を無視すると、光の横断時間は？',
        ['約10万秒', '約10万年'],
        1,
        '1光年は光が真空中を1年間に進む距離です。',
      ],
    ],
    en: 'Milky Way',
    kind: '銀河',
    body: '太陽系を含む銀河。局所銀河群に属する。',
    scale: 100000,
    measure: '恒星円盤の代表直径 約10万光年',
    refs: [
      'https://science.nasa.gov/universe/galaxies/',
      'https://science.nasa.gov/universe/exoplanets/our-milky-way-galaxy-how-big-is-space/',
    ],
    media: {
      label: '科学的想像図・位置解説',
      credit: 'NASA-JPL, Caltech, ESO, Robert Hurt',
      source: 'https://science.nasa.gov/asset/webb/milky-way-and-our-location/',
    },
  },
  {
    id: 'COS-07-001',
    cat: 6,
    evidence: '観測・測定に基づく解説',
    ja: '局所銀河群',
    lessons: [
      [
        '観測と考察',
        '天の川とアンドロメダ銀河を地図上で結び、各銀河の大きさと銀河間の距離を区別してみましょう。',
      ],
    ],
    questions: [
      [
        '天の川とアンドロメダ銀河を含む集団は？',
        ['局所銀河群', '太陽系'],
        0,
        '太陽系は天の川の内部にあり、二つの銀河は同じ銀河群の主要な構成員です。',
      ],
    ],
    en: 'Local Group',
    kind: '銀河群',
    body: '天の川銀河、アンドロメダ銀河などを含む近傍の銀河群。',
    scale: 10000000,
    measure: '代表直径 約1000万光年',
    media: {
      label: '図1｜銀河座標で見た局所銀河群。上段は天の川の衛星銀河、中段はM31群と孤立銀河',
      credit: 'Alan W. McConnachie',
      source: 'https://arxiv.org/pdf/1204.1562#page=77',
    },
    refs: [
      'https://science.nasa.gov/universe/galaxies/',
      'https://science.nasa.gov/earth/earth-observatory/the-galaxy-next-door/',
    ],
  },
  {
    id: 'COS-07-002',
    cat: 6,
    evidence: '観測・測定に基づく解説',
    ja: 'おとめ座銀河団',
    lessons: [
      [
        '観測と考察',
        '空の同じ方向に見える銀河でも、手前と奥では距離が大きく異なる場合があります。',
      ],
    ],
    questions: [
      [
        '所属の検討で空の位置に加えて比較する量は？',
        ['写真の枠の大きさ', '距離や視線速度'],
        1,
        '投影された位置だけでは、同じ銀河団に属するか判断できません。',
      ],
    ],
    en: 'Virgo Cluster',
    kind: '銀河団',
    body: '近傍の銀河団。局所銀河群はその外側に位置する。おとめ座超銀河団と同一ではない。',
    media: {
      label: '銀河団中心部のM87とジェット。銀河団の一部を捉えたハッブル観測像',
      credit:
        'NASA, ESA and the Hubble Heritage Team (STScI/AURA). Acknowledgment: P. Cote and E. Baltz',
      source:
        'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-87/',
    },
    refs: [
      'https://science.nasa.gov/universe/galaxies/',
      'https://science.nasa.gov/universe/galaxies/large-scale-structures/',
    ],
  },
  {
    id: 'COS-09-002',
    cat: 8,
    evidence: '赤方偏移観測・宇宙モデルによる規模推定',
    ja: 'スローン・グレートウォール',
    lessons: [
      [
        '観測と考察',
        '赤方偏移調査の銀河分布図では、一つの点が一つの銀河を表します。密な点の連なりが壁状に見えます。',
      ],
    ],
    questions: [
      [
        '報告された壁の長さは何を測ったもの？',
        ['銀河分布の広がり', '地球から壁までの距離'],
        0,
        '長さと観測者からの距離は別の量です。長さは構造の境界の取り方にも依存します。',
      ],
    ],
    en: 'Sloan Great Wall',
    kind: '壁状構造',
    body: '銀河分布の地図に現れる巨大な壁状構造。規模は構造の定義に依存する。',
    scale: 1370000000,
    measure: '2005年論文の長さ 約13.7億光年（採用した宇宙モデルによる）',
    media: {
      label: '図9｜共動座標で比較した銀河分布。SDSSの切片幅は4度、CfA2は12度',
      credit: 'Gott et al., A Map of the Universe',
      source: 'https://arxiv.org/pdf/astro-ph/0310571#page=51',
    },
    refs: ['https://arxiv.org/abs/astro-ph/0310571'],
  },
  {
    id: 'COS-09-003',
    cat: 8,
    evidence: '観測と構造形成理論',
    ja: '宇宙の網目構造',
    lessons: [['観測と考察', '銀河の多い筋をたどり、筋が集まる場所とその間の低密度域を探します。']],
    questions: [
      [
        'フィラメントの交点に多いのは？',
        ['銀河団', '何もない真空'],
        0,
        '物質が集まる節に銀河団が形成されます。',
      ],
    ],
    en: 'Cosmic Web',
    kind: '一般概念',
    body: '銀河団やフィラメント、壁状構造と低密度のボイドからなる大規模な物質分布。',
    media: {
      label: 'Cosmic Web Imagerによるクエーサー1549+19周辺の観測像。左下にガスのフィラメント',
      credit: 'Christopher Martin (Caltech), Robert Hurt (Caltech)',
      source: 'https://science.nasa.gov/universe/galaxies/large-scale-structures/',
    },
    refs: [
      'https://science.nasa.gov/universe/galaxies/',
      'https://science.nasa.gov/universe/galaxies/large-scale-structures/',
    ],
  },
  {
    id: 'COS-09-004',
    cat: 8,
    evidence: '銀河分布の観測・密度の推定',
    ja: '宇宙ボイド',
    lessons: [['観測と考察', '同じ体積の領域で、同じ明るさの基準を使って銀河数を比べます。']],
    questions: [
      [
        '銀河が少ない領域で最初に確かめるのは？',
        ['物質が存在しないこと', '暗い銀河を観測できる限界'],
        1,
        '遠い領域では暗い銀河を見落としやすいため、検出条件をそろえます。',
      ],
    ],
    en: 'Cosmic Void',
    kind: '一般概念',
    body: '銀河などの物質密度が周辺より低い広大な領域。完全な真空という意味ではない。',
    media: {
      label: '図2と拡張図3a｜密度図の青は低密度域。拡張図の暗い帯は天の川による観測の遮蔽',
      credit: 'Tully et al. (2014)',
      source: 'https://arxiv.org/pdf/1409.0880#page=7',
    },
    refs: [
      'https://science.nasa.gov/universe/galaxies/',
      'https://science.nasa.gov/universe/galaxies/large-scale-structures/',
    ],
  },
  {
    id: 'COS-01-001',
    cat: 0,
    evidence: '観測・測定に基づく解説',
    ja: '地球',
    lessons: [
      ['観測と考察', '地軸の傾きによって、季節ごとに太陽の南中高度と昼の長さが変わります。'],
    ],
    questions: [
      [
        '北半球の中緯度が夏のとき、南半球の中緯度は？',
        ['冬', '夏'],
        0,
        '太陽までの距離は両半球でほぼ同じでも、日射の受け方は反対に変化します。',
      ],
    ],
    en: 'Earth',
    kind: '惑星',
    body: '太陽系の第3惑星。赤道直径と平均直径は異なる。',
    extra: '質量 約5.97 × 10²⁴ kg／太陽を基準とする軌道長半径 約149.6 × 10⁶ km（NASA表の丸め値）',
    refs: ['https://science.nasa.gov/earth/facts/', PLANET_FACTS, PLANET_FACTS_NOTES],
    scale: 1.3483102638817994e-9,
    measure: '赤道直径 約12,756 km',
    media: {
      label: '実写真｜アポロ17号から撮影した地球（1972年12月7日）',
      credit: 'Apollo 17 crew / NASA',
      source: 'https://science.nasa.gov/svs/the-blue-marble-from-apollo-17-101/',
      terms: NASA_MEDIA,
      image: '../assets/cosmos/apollo17-blue-marble.webp',
    },
  },
  {
    id: 'COS-01-002',
    cat: 0,
    evidence: '観測された軌道長半径に基づく代表寸法の計算',
    ja: '太陽系（海王星軌道まで）',
    media: {
      label:
        '模式図｜太陽からの距離を対数目盛で示した図。海王星軌道の外にもオールトの雲が広がると考えられる。',
      credit: 'NASA/JPL-Caltech',
      source:
        'https://science.nasa.gov/resource/oort-cloud-and-scale-of-the-solar-system-infographic/',
      terms: NASA_MEDIA,
      image: '../assets/cosmos/pia22921.jpg',
    },
    lessons: [
      [
        '観測と考察',
        '海王星の軌道を半径約30天文単位の円とみなします。さらに遠くにも太陽の重力を受ける天体があります。',
      ],
    ],
    questions: [
      [
        '軌道の直径はおよそ何天文単位？',
        ['30', '60'],
        1,
        '直径は半径の2倍です。ここでの境界は惑星軌道の比較用です。',
      ],
    ],
    en: 'Solar System (Neptune orbit)',
    kind: '惑星軌道の規模',
    body: '海王星の平均軌道半径は約30 AU。ここで示す60 AUは軌道の代表直径であり、オールトの雲を含む太陽系全体の境界ではない。',
    refs: [
      'https://science.nasa.gov/resource/oort-cloud-and-scale-of-the-solar-system-infographic/',
    ],
    scale: 0.0009487504445892394,
    measure: '海王星軌道の代表直径 約60 AU',
  },
  {
    id: 'COS-01-003',
    cat: 0,
    evidence: '観測・測定に基づく解説',
    ja: '月',
    en: 'Moon',
    kind: '地球の自然衛星',
    body: '地球からの平均距離は約38万4400 km。楕円軌道を進むので距離は変化する。',
    scale: 3475 / KM_PER_LIGHT_YEAR,
    measure: '赤道直径 約3,475 km',
    extra: '質量 約0.073 × 10²⁴ kg（NASA表の丸め値）',
    media: {
      label: '月探査機LROが撮影した月面のピエラッツォ・クレーター',
      credit: 'NASA/GSFC/Arizona State University',
      source: 'https://science.nasa.gov/moon/',
    },
    refs: ['https://science.nasa.gov/moon/facts/', PLANET_FACTS, PLANET_FACTS_NOTES],
    lessons: [
      [
        '光で測る距離',
        '光速を毎秒約30万 kmとすると、月までの片道は約1.28秒です。レーザー測距では反射して戻るまでの時間を測り、光速を掛けて2で割ります。',
      ],
    ],
    questions: [
      [
        '平均距離を使った光の往復時間の概算は？',
        ['約1.28秒', '約2.56秒'],
        1,
        '往復の道のりは片道の2倍です。地上局と月面反射器の位置による違いは省いています。',
      ],
    ],
  },
  {
    id: 'COS-01-004',
    cat: 0,
    evidence: '観測・測定に基づく解説',
    ja: '火星',
    en: 'Mars',
    kind: '岩石惑星',
    body: '火星の1年は地球の約687日。火星の太陽日をソルと呼ぶ。',
    scale: 6792 / KM_PER_LIGHT_YEAR,
    measure: '赤道直径 約6,792 km',
    extra: '質量 約0.642 × 10²⁴ kg／太陽を基準とする軌道長半径 約228.0 × 10⁶ km（NASA表の丸め値）',
    media: {
      label: '火星探査車パーサヴィアランスがAirey Hillから撮影した993枚の全周合成像',
      credit: 'NASA/JPL-Caltech/ASU/MSSS',
      source: 'https://science.nasa.gov/mission/mars-2020-perseverance/science/',
    },
    refs: ['https://science.nasa.gov/mars/facts/', PLANET_FACTS, PLANET_FACTS_NOTES],
    lessons: [
      [
        '時間の単位',
        '火星の1年は約669.6ソルです。同じ公転時間でも、何を1日とするかで日数が変わります。',
      ],
    ],
    questions: [
      [
        '1ソルは地球の平均太陽日と比べて？',
        ['少し長い', '少し短い'],
        0,
        '687 ÷ 669.6 ≈ 1.026。1ソルは地球の約24.6時間に相当します。',
      ],
    ],
  },
  {
    id: 'COS-01-005',
    cat: 0,
    evidence: '観測・測定に基づく解説',
    ja: '木星',
    en: 'Jupiter',
    kind: '巨大ガス惑星',
    body: '木星は約10時間で自転する。雲の明暗の帯には強い東西の流れがある。',
    scale: 142984 / KM_PER_LIGHT_YEAR,
    measure: '赤道直径 約142,984 km',
    extra: '質量 約1898 × 10²⁴ kg／太陽を基準とする軌道長半径 約778.5 × 10⁶ km（NASA表の丸め値）',
    media: {
      label: '2019年2月12日にジュノーが撮影した大赤斑。3枚を用いた色強調画像',
      credit: 'Kevin M. Gill (CC-BY), NASA/JPL-Caltech/SwRI/MSSS',
      source: 'https://science.nasa.gov/jupiter/facts/',
    },
    refs: ['https://science.nasa.gov/jupiter/facts/', PLANET_FACTS, PLANET_FACTS_NOTES],
    lessons: [
      [
        '観測計画',
        '木星には地球のような固い地面がなく、雲の模様は風で移動します。模様を追うときは自転と大気の運動を分けて考えます。',
      ],
    ],
    questions: [
      [
        '自転周期を10時間とすると地球の30時間で何回転？',
        ['約3回転', '約30回転'],
        0,
        '30時間を1回転の10時間で割ります。雲が同じ位置に戻る保証はありません。',
      ],
    ],
  },
  {
    id: 'COS-01-006',
    cat: 0,
    evidence: '観測・測定に基づく解説',
    ja: '土星',
    en: 'Saturn',
    kind: '巨大ガス惑星',
    body: '環は氷や岩石の粒が集まった構造で、場所によって公転速度が異なる。',
    scale: 120536 / KM_PER_LIGHT_YEAR,
    measure: '赤道直径 約120,536 km',
    extra: '質量 約568 × 10²⁴ kg／太陽を基準とする軌道長半径 約1432.0 × 10⁶ km（NASA表の丸め値）',
    media: {
      label: '2016年10月28日のカッシーニ観測による土星と主な環',
      credit: 'NASA/JPL-Caltech/Space Science Institute',
      source: 'https://science.nasa.gov/saturn/facts/',
    },
    refs: ['https://science.nasa.gov/saturn/facts/', PLANET_FACTS, PLANET_FACTS_NOTES],
    lessons: [
      [
        '環の運動',
        '土星の重力だけを考えた円軌道では、中心から遠い粒ほど軌道を一周する時間が長くなります。',
      ],
    ],
    questions: [
      [
        '内側と外側の粒を結ぶ線は、時間が経っても土星の中心を通り続ける？',
        ['通り続ける', 'ずれていく'],
        1,
        '公転周期が異なるため、初めに同じ方向に並んだ粒も異なる角度まで進みます。',
      ],
    ],
  },
  {
    id: 'COS-01-007',
    cat: 0,
    evidence: '観測・測定に基づく解説',
    ja: '水星',
    en: 'Mercury',
    kind: '岩石惑星',
    body: '太陽に最も近い惑星。公転周期は約88地球日、自転周期は約59地球日。',
    scale: 4879 / KM_PER_LIGHT_YEAR,
    measure: '赤道直径 約4,879 km',
    extra: '質量 約0.330 × 10²⁴ kg／太陽を基準とする軌道長半径 約57.9 × 10⁶ km（NASA表の丸め値）',
    media: {
      label: 'メッセンジャーが撮影した水星。下部にドビュッシー・クレーター',
      credit:
        'NASA/Johns Hopkins University Applied Physics Laboratory/Carnegie Institution of Washington',
      source: 'https://science.nasa.gov/mercury/facts/',
    },
    refs: ['https://science.nasa.gov/mercury/facts/', PLANET_FACTS, PLANET_FACTS_NOTES],
    lessons: [
      [
        '太陽日と自転周期',
        '遠くの星を基準にした自転と、太陽を基準にした昼夜の繰り返しは異なります。水星では太陽の周りを2周する間に3回自転し、平均太陽日は約176地球日です。',
      ],
    ],
    questions: [
      [
        '水星の平均太陽日が1日経つ間に、水星は太陽の周りを何周する？',
        ['約2周', '約3周'],
        0,
        '176 ÷ 88 ＝ 2。3回というのは遠くの星を基準にした自転の回数です。',
      ],
    ],
  },
  {
    id: 'COS-01-008',
    cat: 0,
    evidence: '観測・測定に基づく解説',
    ja: '金星',
    media: {
      label: '観測画像｜マリナー10号が1974年に捉えた金星の雲。地表は雲の下に隠れている。',
      credit: 'NASA/JPL-Caltech',
      source: 'https://science.nasa.gov/venus/facts/',
      terms: NASA_MEDIA,
      image: '../assets/cosmos/pia23791.jpg',
    },
    en: 'Venus',
    kind: '岩石惑星',
    body: '地球とは逆向きにゆっくり自転する。自転周期は約243地球日、公転周期は約225地球日。',
    scale: 12104 / KM_PER_LIGHT_YEAR,
    measure: '赤道直径 約12,104 km',
    extra: '質量 約4.87 × 10²⁴ kg／太陽を基準とする軌道長半径 約108.2 × 10⁶ km（NASA表の丸め値）',
    refs: ['https://science.nasa.gov/venus/facts/', PLANET_FACTS, PLANET_FACTS_NOTES],
    lessons: [
      [
        '回転の向き',
        '金星では太陽が西から昇り東に沈む向きに動きます。自転にかかる時間を比べるときは、昼夜の長さではなく遠くの星に対する向きが一周する時間を使います。',
      ],
    ],
    questions: [
      [
        '金星が太陽の周りを1周する間の自転は何回？',
        ['1回を超える', '1回に満たない'],
        1,
        '225 ÷ 243 ≈ 0.93。回転の向きに関係なく、回数は経過時間を自転周期で割って求めます。',
      ],
    ],
  },
  {
    id: 'COS-01-009',
    cat: 0,
    evidence: '観測・測定に基づく解説',
    ja: '天王星',
    media: {
      label: '観測画像｜ボイジャー2号が1986年に撮影した淡い青緑色の天王星。',
      credit: 'NASA/JPL-Caltech',
      source: 'https://science.nasa.gov/uranus/facts/',
      terms: NASA_MEDIA,
      image: '../assets/cosmos/pia18182.jpg',
    },
    en: 'Uranus',
    kind: '巨大氷惑星',
    body: '自転軸の傾きは公転面の垂線に対して約98度。公転周期は約84地球年。',
    scale: 51118 / KM_PER_LIGHT_YEAR,
    measure: '赤道直径 約51,118 km',
    extra: '質量 約86.8 × 10²⁴ kg／太陽を基準とする軌道長半径 約2867.0 × 10⁶ km（NASA表の丸め値）',
    refs: ['https://science.nasa.gov/uranus/facts/', PLANET_FACTS, PLANET_FACTS_NOTES],
    lessons: [
      [
        '極の昼と夜',
        '横倒しに近い姿勢なので、片方の極に長い昼が続く間、反対側の極では長い夜が続きます。自転周期は約17時間でも、極の明暗は公転によって変化します。',
      ],
    ],
    questions: [
      [
        '円軌道と仮定すると、一方の極が太陽側を向く夏至から次の冬至までの長さは？',
        ['約17時間', '約42地球年'],
        1,
        '公転の半周にあたるので、84 ÷ 2 ＝ 42地球年です。',
      ],
    ],
  },
  {
    id: 'COS-01-010',
    cat: 0,
    evidence: '観測・測定に基づく解説',
    ja: '海王星',
    media: {
      label:
        '観測画像の合成｜ボイジャー2号が1989年に撮影した海王星。青色の濃さは画像処理に依存する。',
      credit: 'NASA/JPL-Caltech',
      source: 'https://science.nasa.gov/neptune/facts/',
      terms: NASA_MEDIA,
      image: '../assets/cosmos/pia01492.jpg',
    },
    en: 'Neptune',
    kind: '巨大氷惑星',
    body: '太陽系の8惑星で最も外側を公転する。自転周期は約16時間、公転周期は約165地球年。',
    scale: 49528 / KM_PER_LIGHT_YEAR,
    measure: '赤道直径 約49,528 km',
    extra: '質量 約102 × 10²⁴ kg／太陽を基準とする軌道長半径 約4515.0 × 10⁶ km（NASA表の丸め値）',
    refs: ['https://science.nasa.gov/neptune/facts/', PLANET_FACTS, PLANET_FACTS_NOTES],
    lessons: [
      [
        '周期から運動を比べる',
        '太陽の周りを一周する角度はどの惑星も360度です。海王星が1地球年に公転する平均角度は、360度を165で割って見積もれます。',
      ],
    ],
    questions: [
      [
        '太陽を中心に見ると、海王星は1地球年に平均で何度進む？',
        ['約2.2度', '約22度'],
        0,
        '360 ÷ 165 ≈ 2.18度。地球から見える天球上の移動には地球自身の運動も影響します。',
      ],
    ],
  },
  {
    id: 'COS-01-011',
    cat: 0,
    evidence: '観測・測定に基づく解説',
    ja: '小惑星',
    en: 'Asteroids',
    kind: '小天体',
    body: '既知の小惑星の多くは、火星と木星の軌道の間にある小惑星帯で太陽を回る。',
    media: {
      label: '2019年3月7日にOSIRIS-RExのPolyCamが撮影したベンヌ南半球の岩塊',
      credit: 'NASA',
      source: 'https://science.nasa.gov/solar-system/asteroids/101955-bennu/',
    },
    refs: ['https://science.nasa.gov/solar-system/asteroids/facts/'],
    lessons: [
      [
        '分布と分類',
        '地球の軌道に近づく小惑星もあります。小惑星帯は天体が集中する場所の名前で、小惑星を定義する境界ではありません。',
      ],
    ],
    questions: [
      [
        '地球に近づく軌道なら小惑星とは呼べない？',
        ['呼べない', '呼べる'],
        1,
        '地球近傍小惑星も小惑星の一群です。',
      ],
    ],
  },
  {
    id: 'COS-01-012',
    cat: 0,
    evidence: '観測・測定に基づく解説',
    ja: '彗星',
    en: 'Comets',
    kind: '小天体',
    body: '太陽に近づくと核の氷からガスが出て、ちりとともに核の周囲にコマをつくる。',
    media: {
      label: '2005年7月4日、ディープ・インパクトの衝突実験から67秒後のテンペル第1彗星',
      credit: 'NASA/JPL-Caltech/UMD',
      source: 'https://science.nasa.gov/solar-system/comets/facts/',
    },
    refs: ['https://science.nasa.gov/solar-system/comets/facts/'],
    lessons: [
      [
        '尾から太陽を探す',
        'ちりの尾には太陽光の圧力が働き、イオンの尾は太陽風の影響を受けます。二つの尾が別々の方向に伸びて見えることがあります。',
      ],
    ],
    questions: [
      [
        'イオンの尾が画像の右へ伸びている。太陽はおおむねどちら？',
        ['左', '右'],
        0,
        'イオンの尾は太陽の反対側に伸びます。彗星の進行方向は尾だけでは決められません。',
      ],
    ],
  },
  {
    id: 'COS-01-013',
    cat: 0,
    evidence: '観測・測定に基づく解説',
    ja: '冥王星',
    en: 'Pluto',
    kind: '準惑星',
    body: '太陽を約248地球年で一周する。軌道は楕円形で、地球の公転面に対して傾いている。',
    scale: 2376 / KM_PER_LIGHT_YEAR,
    measure: '赤道直径 約2,376 km',
    extra:
      '質量 約0.0130 × 10²⁴ kg／太陽を基準とする軌道長半径 約5906.4 × 10⁶ km（NASA表の丸め値）',
    media: {
      label: 'ニューホライズンズが2015年7月13日に撮影した冥王星のハート形の地域',
      credit: 'NASA/JHUAPL/SwRI',
      source: 'https://science.nasa.gov/dwarf-planets/pluto/facts/',
    },
    refs: ['https://science.nasa.gov/dwarf-planets/pluto/facts/', PLANET_FACTS, PLANET_FACTS_NOTES],
    lessons: [
      [
        '衛星カロンの見え方',
        'カロンが冥王星を一周する時間と、冥王星が自転する時間は同じです。冥王星でカロンが頭上に見える地点に立つと、カロンは空のほぼ同じ位置にとどまります。',
      ],
    ],
    questions: [
      [
        '冥王星が太陽を一周する間に地球は約何周する？',
        ['約1周', '約248周'],
        1,
        '公転周期を地球の1年で割ると約248周です。カロンの公転周期とは区別します。',
      ],
    ],
  },
  {
    id: 'COS-02-001',
    cat: 1,
    evidence: '観測・測定に基づく解説',
    ja: '太陽系外惑星',
    lessons: [
      [
        '観測と考察',
        '恒星面の明るさが一様で、惑星が完全に恒星面内に見えると仮定すると、減光率は半径比の2乗に近くなります。',
      ],
    ],
    questions: [
      [
        '恒星の光が1％減るとき、惑星の半径は恒星の約何倍？',
        ['0.01倍', '0.1倍'],
        1,
        '面積比が0.01なので、半径比はその平方根の0.1です。星の縁の暗さなどは無視した計算です。',
      ],
    ],
    en: 'Exoplanet',
    kind: '一般概念',
    body: '太陽系外にある惑星。多くは太陽以外の恒星を公転する。掲載画像は PDS 70 b の例。',
    refs: ['https://science.nasa.gov/exoplanets/what-is-an-exoplanet/'],
    portal: true,
    media: {
      label: '直接撮像｜PDS 70 b（中心の恒星光を抑制。惑星は中心の右側の輝点）',
      credit: 'ESO/A. Müller et al.',
      source: 'https://www.eso.org/public/images/eso1821a/',
      terms: 'https://www.eso.org/public/outreach/copyright/',
      image: '../assets/exoplanets/gallery/eso1821a.webp',
    },
  },
  {
    id: 'COS-03-001',
    cat: 2,
    evidence: '観測・測定と恒星物理理論',
    ja: '太陽',
    lessons: [
      [
        '観測と考察',
        '太陽の中心では、水素の原子核からヘリウムができる過程で質量の一部がエネルギーに変わります。',
      ],
    ],
    questions: [
      [
        '太陽が長期間光る主なエネルギー源は？',
        ['核融合', '酸素による燃焼'],
        0,
        '中心の高温・高密度が核融合を支えています。',
      ],
    ],
    en: 'Sun',
    kind: '恒星',
    body: '太陽系の中心にある恒星。',
    media: {
      label: '太陽の極端紫外線像（SDO/AIA、17.1 nm）。2015年1月11日〜2016年1月21日の23枚を合成',
      credit: 'NASA Goddard Space Flight Center/SDO/S. Wiessinger',
      source: 'https://svs.gsfc.nasa.gov/12144/',
    },
    refs: [
      'https://science.nasa.gov/sun/facts/',
      'https://nssdc.gsfc.nasa.gov/planetary/factsheet/ves.html',
    ],
    scale: 1.4798011676344615e-7,
    measure: '平均直径 約140万 km',
    extra: '質量 約1.989 × 10³⁰ kg（NASA表の丸め値）',
  },
  {
    id: 'COS-03-002',
    cat: 2,
    evidence: '観測と恒星進化理論',
    ja: '白色矮星',
    media: {
      label: '想像図｜白色矮星 LSPM J0207+3331 の周囲の塵の環と、重力で崩れる小惑星。',
      credit: 'NASA’s Goddard Space Flight Center/Scott Wiessinger',
      source: 'https://science.nasa.gov/universe/stars/types/',
      terms: NASA_MEDIA,
      image: '../assets/cosmos/lspm-j0207.jpg',
    },
    lessons: [
      ['観測と考察', '太陽に近い質量の星が進化して外層を失った後、高温の中心部が残ります。'],
    ],
    questions: [
      [
        '白色矮星が徐々に暗くなる主な理由は？',
        ['周囲の惑星が光を遮る', '蓄えた熱を放射して冷える'],
        1,
        '通常の孤立した白色矮星は、主系列星のように中心で水素核融合を続けません。',
      ],
    ],
    en: 'White Dwarf',
    kind: '恒星残骸',
    body: '低・中質量星の進化末期に残る高密度の核。徐々に冷却する。',
    refs: ['https://science.nasa.gov/universe/stars/types/'],
  },
  {
    id: 'COS-04-001',
    cat: 3,
    evidence: '観測と恒星進化理論',
    ja: '中性子星',
    lessons: [
      [
        '観測と考察',
        '大質量星の中心部が崩壊した後に残ることがあります。密度は質量を体積で割った値です。',
      ],
    ],
    questions: [
      [
        '質量一定の球で半径が半分になると平均密度は？',
        ['8倍', '2倍'],
        0,
        '体積は半径の3乗に比例するため、体積が8分の1なら密度は8倍です。',
      ],
    ],
    en: 'Neutron Star',
    kind: '恒星残骸',
    body: '大質量星の進化末期に形成され得る高密度のコンパクト天体。',
    media: {
      label: '中性子星の一例、ほ座パルサー。チャンドラ観測像の中央の白い点',
      credit: 'NASA/CXC/Univ of Toronto/M. Durant et al.',
      source: 'https://science.nasa.gov/universe/stars/types/',
    },
    refs: ['https://science.nasa.gov/universe/stars/types/'],
  },
  {
    id: 'COS-04-002',
    cat: 3,
    evidence: '観測された周期信号と中性子星モデル',
    ja: 'パルサー',
    lessons: [['観測と考察', '自転する中性子星の放射ビームが視線を横切ると信号が届きます。']],
    questions: [
      [
        '1回転につき1回検出し、周期が0.2秒なら1秒に何回？',
        ['2回', '5回'],
        1,
        '周波数は周期の逆数です。ビームの向きによっては地球から検出できません。',
      ],
    ],
    en: 'Pulsar',
    kind: '中性子星',
    body: '回転に伴い放射ビームが観測者の方向を周期的に通過する中性子星。',
    media: {
      label: 'ほ座パルサーとジェット。チャンドラのX線データを青で表示',
      credit: 'NASA/CXC/Univ of Toronto/M. Durant et al.',
      source: 'https://chandra.harvard.edu/photo/2013/vela/',
    },
    refs: ['https://science.nasa.gov/universe/stars/types/'],
  },
  {
    id: 'COS-05-001',
    cat: 4,
    evidence: '観測と恒星進化理論',
    ja: '惑星状星雲',
    lessons: [['観測と考察', '星が放出したガスが高温の中心星からの紫外線で電離し、光を放ちます。']],
    questions: [
      [
        '環のように見える部分の主成分は？',
        ['星から放出されたガス', '惑星の表面'],
        0,
        '名称はかつての望遠鏡での見え方に由来します。赤外線では塵の構造も調べられます。',
      ],
    ],
    en: 'Planetary Nebula',
    kind: '星雲',
    body: '進化した恒星の外層から放出されたガスが光る構造。名称に反して惑星そのものではない。',
    refs: ['https://science.nasa.gov/universe/stars/types/'],
    media: {
      label: '代表例の赤外線観測画像（M57）',
      credit: 'ESA/Webb, NASA, CSA, M. Barlow, N. Cox, R. Wesson',
      source: 'https://science.nasa.gov/asset/webb/ring-nebula-miri-image/',
    },
  },
  {
    id: 'COS-07-003',
    cat: 6,
    evidence: '観測・測定に基づく解説',
    ja: 'かみのけ座銀河団',
    lessons: [
      ['観測と考察', '銀河団内の銀河の視線速度を測り、平均からどの程度ばらつくかを調べます。'],
    ],
    questions: [
      [
        '銀河団内部の運動の指標になるのは？',
        ['銀河団全体の後退速度だけ', '個々の銀河の速度のばらつき'],
        1,
        '銀河団全体の運動を差し引くと、内部の運動を調べられます。',
      ],
    ],
    en: 'Coma Cluster',
    kind: '銀河団',
    body: '1000個を超える銀河を含む代表的な銀河団。NASAの解説では2000万光年を超える広がり。',
    media: {
      label: '図9｜CfA2グレートウォール中央のかみのけ座銀河団。銀河の分布図',
      credit: 'Gott et al., A Map of the Universe',
      source: 'https://arxiv.org/pdf/astro-ph/0310571#page=51',
    },
    refs: ['https://science.nasa.gov/universe/galaxies/large-scale-structures/'],
    measure: '広がり 2000万光年超（下限表現のため比較軸から除外）',
  },
  {
    id: 'COS-08-002',
    cat: 7,
    evidence: '銀河分布の観測・重力流域のモデル推定',
    ja: 'シャプレー超銀河団',
    lessons: [
      [
        '観測と考察',
        '距離測定の誤差を考慮した複数の速度場を再構成し、流れがどの領域に向かうかを比較します。',
      ],
    ],
    questions: [
      [
        '再構成によって流域の境界が異なったら？',
        ['不確かさとともに示す', '最多の境界を絶対視する'],
        0,
        '観測には誤差と空間的な偏りがあり、流域の帰属は確率的に評価されます。',
      ],
    ],
    en: 'Shapley Supercluster',
    kind: '超銀河団・重力流域研究',
    body: 'シャプレー方向の銀河の集中域。2024年の研究で推定されたシャプレー重力流域の境界と、銀河の密度で定義する超銀河団の境界は定義が異なる。',
    media: {
      label: '図5｜速度場から推定したシャプレーなどの流域と流線の終点。質量集中の輪郭とは異なる',
      credit: 'Valade et al. (2024)',
      source: 'https://arxiv.org/pdf/2409.17261#page=12',
    },
    refs: ['https://www.nature.com/articles/s41550-024-02370-0'],
  },
  {
    id: 'COS-10-001',
    cat: 9,
    evidence: '観測された放射と初期宇宙の理論',
    ja: '宇宙マイクロ波背景放射',
    lessons: [
      [
        '観測と考察',
        '宇宙が膨張すると光の波長も伸びます。黒体放射の温度は宇宙の尺度因子に反比例します。',
      ],
    ],
    questions: [
      [
        '宇宙の尺度因子が今の2倍になると、約2.7 Kの背景放射は？',
        ['約5.4 K', '約1.35 K'],
        1,
        '断熱膨張を仮定すると温度は半分になります。温度差の地図と平均温度は別の量です。',
      ],
    ],
    en: 'Cosmic Microwave Background',
    kind: '一般概念',
    body: '宇宙誕生から約38万年後に光が物質とほぼ分離した時代に由来する放射。現在の温度は約2.7 K。',
    media: {
      label: 'WMAPの5周波数の地図を重み付け合成し、銀河系の前景放射を抑えた背景放射の温度ゆらぎ',
      credit: 'NASA, LAMBDA Archive Team',
      source:
        'https://science.nasa.gov/astrophysics/programs/physics-of-the-cosmos/big-bang-and-the-evolution-of-the-universe/',
    },
    refs: [
      'https://science.nasa.gov/astrophysics/programs/physics-of-the-cosmos/big-bang-and-the-evolution-of-the-universe/',
    ],
  },
  {
    id: 'COS-10-002',
    cat: 9,
    evidence: '重力効果の観測から推定・粒子の正体は未解明',
    ja: '暗黒物質',
    lessons: [
      [
        '観測と考察',
        '遠方銀河の像が重力でゆがむ度合いから、手前にある物質の質量分布を推定できます。',
      ],
    ],
    questions: [
      [
        '重力レンズが直接制約するのは？',
        ['光路に沿った質量分布', '暗黒物質粒子の種類'],
        0,
        '重力には通常の物質も寄与します。光の曲がりだけで粒子の正体までは決まりません。',
      ],
    ],
    en: 'Dark Matter',
    kind: '一般概念',
    body: '光との相互作用で直接検出することが難しく、重力効果から存在が推定される物質成分。暗黒エネルギーとは別の概念。',
    media: {
      label:
        '銀河団Abell 2744。赤はX線を放つガス、青は重力レンズから推定した暗黒物質を含む総質量分布',
      credit:
        'NASA, ESA, J. Merten (Institute for Theoretical Astrophysics, Heidelberg/Astronomical Observatory of Bologna), and D. Coe (STScI)',
      source: 'https://science.nasa.gov/dark-energy/',
    },
    refs: ['https://science.nasa.gov/dark-matter/'],
  },
  {
    id: 'COS-08-003',
    cat: 7,
    evidence: '銀河分布に基づく分類・境界は定義依存',
    ja: 'おとめ座超銀河団',
    lessons: [
      ['観測と考察', '銀河の密集を描いた地図と、銀河の固有速度を矢印で示した地図を比べます。'],
    ],
    questions: [
      [
        '二つの地図で境界が異なる理由は？',
        ['銀河の分布と流れで定義が違う', '銀河と恒星が同じだから'],
        0,
        '空間分布のまとまりと、流れが収束する範囲は一致するとは限りません。',
      ],
    ],
    en: 'Virgo Supercluster',
    kind: '局所超銀河団',
    body: 'おとめ座銀河団を中心に局所銀河群まで広がる銀河の分布に基づく呼称。銀河の固有運動から境界を推定したラニアケアとは定義が異なる。',
    media: {
      label: '図1｜緑が従来の局所超銀河団。外側の境界面はラニアケアの流域',
      credit: 'Tully et al. (2014)',
      source: 'https://arxiv.org/pdf/1409.0880#page=6',
    },
    refs: ['https://arxiv.org/abs/1409.0880'],
  },
  {
    id: 'COS-10-003',
    cat: 9,
    evidence: '宇宙膨張の観測に基づくモデル推定',
    ja: '観測可能な宇宙',
    lessons: [
      [
        '観測と考察',
        '光の飛行時間と、現在の同一宇宙時刻で定義した距離を区別します。膨張宇宙では光が進む間に空間の尺度も変わります。',
      ],
    ],
    questions: [
      [
        '光速と飛行時間の積だけで現在の距離は求まる？',
        ['常に求まる', '膨張の履歴も必要'],
        1,
        'どの時代の距離を指すかを定め、光が通った各時代の膨張を考慮します。',
      ],
    ],
    en: 'Observable Universe',
    kind: '観測者に依存する領域',
    body: '宇宙の歴史の中で信号が私たちに届き得た範囲。光が進む間にも宇宙が膨張するため、現在の距離は光速と経過時間の積とは異なる。',
    extra:
      '粒子地平線は因果的な限界。宇宙背景放射が最後に散乱した面はその内側にあり、宇宙全体の端ではない。',
    scale: 92e9,
    measure: '現在の粒子地平線の推定直径 約920億光年（宇宙モデル依存）',
    media: {
      label: '図1｜粒子地平線と過去の光円錐を時空図で比較したモデル（ΩM＝0.3、ΩΛ＝0.7）',
      credit: 'Davis & Lineweaver, Expanding Confusion',
      source: 'https://arxiv.org/pdf/astro-ph/0310808#page=3',
    },
    refs: [
      'https://www.nasa.gov/science-research/astrophysics/how-big-is-space-we-asked-a-nasa-expert-episode-61/',
      'https://arxiv.org/abs/astro-ph/0310808',
    ],
  },
  {
    id: 'COS-04-003',
    cat: 3,
    evidence: '観測証拠と一般相対性理論',
    ja: 'ブラックホール',
    en: 'Black Hole',
    kind: 'コンパクト天体',
    body: '事象の地平面の内側から外部へ光が届かない時空領域。周囲の物質の運動や放射、重力波などから性質を調べる。',
    extra:
      'EHTが2019年に発表したM87中心のブラックホールは、電波干渉計の観測データから再構成した周囲の発光リングと影。内部の撮影ではない。',
    refs: [
      'https://science.nasa.gov/universe/black-holes/',
      'https://eventhorizontelescope.org/press-release-april-10-2019-astronomers-capture-first-image-black-hole',
    ],
    lessons: [
      ['導入', 'ブラックホールの地平面は固体表面ではなく、外部への因果的な境界です。'],
      [
        '観測と考察',
        '観測された暗い影の広がりと地平面の大きさは同じではありません。周囲のプラズマの放射と光の経路をモデル化します。',
      ],
    ],
    questions: [
      [
        'EHT画像で明るく見える部分は何を表す？',
        ['地平面内部から届く光', 'ブラックホール周囲の電波放射'],
        1,
        '周囲の放射と重力による光の曲がりを観測し、画像を再構成しています。',
      ],
    ],
    media: {
      label: '電波干渉計データから再構成したM87中心のブラックホールの影',
      credit: 'Event Horizon Telescope Collaboration',
      source:
        'https://eventhorizontelescope.org/press-release-april-10-2019-astronomers-capture-first-image-black-hole',
    },
  },
  {
    id: 'COS-06-002',
    cat: 5,
    evidence: '観測・測定に基づく解説',
    ja: '銀河の形態',
    en: 'Galaxy Morphology',
    kind: '分類',
    body: '銀河の形態は渦巻、楕円、不規則などに分けられる。観測方向や銀河同士の相互作用によっても見かけは変化する。',
    media: {
      label: '銀河の形態の一例。ハッブル宇宙望遠鏡による楕円銀河NGC 2865の観測像',
      credit: 'ESA/Hubble & NASA',
      source: 'https://science.nasa.gov/universe/galaxies/types/',
    },
    refs: ['https://science.nasa.gov/universe/galaxies/types/'],
    lessons: [
      [
        '観測と考察',
        '渦巻銀河の円盤を横から見ると、正面から見える渦巻腕を識別しにくくなります。形態分類には画像の投影効果も考慮します。',
      ],
    ],
    questions: [
      [
        '渦巻腕が見えない画像だけで楕円銀河と断定できる？',
        ['できる', '観測方向などの検討が必要'],
        1,
        '横向きの渦巻銀河では腕が投影によって見えにくい場合があります。',
      ],
    ],
  },
  {
    id: 'COS-10-004',
    cat: 9,
    evidence: '一般相対性理論の予測と直接検出',
    ja: '重力波',
    en: 'Gravitational Waves',
    kind: '時空の波動',
    body: '一般相対性理論が予測する時空の変化の伝播。合体するブラックホールや中性子星などが発生源となり、レーザー干渉計で微小な相対距離変化を調べる。',
    extra: '2015年のGW150914はLIGOによる初の直接検出事例で、連星ブラックホールの合体と解釈された。',
    media: {
      label:
        '図1｜GW150914。上段はフィルター処理した2検出器の観測波形、2段目の実線は数値相対論の波形',
      credit: 'B. P. Abbott et al. (LIGO Scientific Collaboration and Virgo Collaboration)',
      source: 'https://arxiv.org/pdf/1602.03837#page=2',
    },
    refs: [
      'https://www.ligo.caltech.edu/page/what-are-gw',
      'https://www.ligo.caltech.edu/page/press-release-gw150914',
    ],
    lessons: [
      ['基本', 'ひずみは相対的な長さ変化を表す無次元量です。重力波は真空中を光速で伝播します。'],
      [
        '観測と考察',
        'レーザー干渉計は二つの腕の長さの変化を光の位相差で検出します。装置の雑音との区別が重要です。',
      ],
    ],
    questions: [
      [
        '重力波を伝えるために空気などの物質は必要？',
        ['必要', '必要ない'],
        1,
        '重力波は音波とは異なり、真空中も伝わる時空の波動です。',
      ],
    ],
  },
  {
    id: 'COS-10-005',
    cat: 9,
    evidence: '加速膨張の観測を説明するモデル成分・正体は未解明',
    ja: '暗黒エネルギー',
    en: 'Dark Energy',
    kind: '宇宙論のモデル成分',
    body: '宇宙の加速膨張を説明するために導入される成分。宇宙定数などのモデルがあるが、その物理的正体は未解明。',
    media: {
      label: '図5｜超新星の等級と赤方偏移。観測値と宇宙定数を含む複数の膨張モデルの予測を比較',
      credit: 'Davis & Lineweaver, Expanding Confusion',
      source: 'https://arxiv.org/pdf/astro-ph/0310808#page=14',
    },
    refs: ['https://science.nasa.gov/dark-energy/'],
    lessons: [
      ['導入', '遠方のIa型超新星の明るさと赤方偏移を調べると、宇宙の膨張史を制約できます。'],
      [
        '観測と考察',
        '暗黒エネルギーの割合や性質は仮定した宇宙モデルと観測データの組み合わせに依存します。暗黒物質とは区別します。',
      ],
    ],
    questions: [
      [
        '超新星の観測が示す宇宙の加速膨張と暗黒エネルギーの正体の確定は同じ？',
        ['同じ', '正体は別途検証が必要'],
        1,
        '加速膨張の証拠が得られても、その物理的原因の一意な決定を意味しません。',
      ],
    ],
  },
];
