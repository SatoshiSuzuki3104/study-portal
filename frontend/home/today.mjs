import { DAILY_EVENTS, DAILY_EVENT_YEAR, EVENT_THEMES } from './today-events.mjs';

// Date-indexed public information. Government holidays and Wikipedia references are distinguished.
const HOLIDAY_SOURCE = 'https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html';
const LICENSE = 'https://creativecommons.org/licenses/by-sa/4.0/';
const CACHE_KEY = 'nexus.home.today.v1';
const ATTEMPT_KEY = 'nexus.home.today.attempt.v1';
const HOLIDAYS = {
  2026: {
    '01-01': '元日',
    '01-12': '成人の日',
    '02-11': '建国記念の日',
    '02-23': '天皇誕生日',
    '03-20': '春分の日',
    '04-29': '昭和の日',
    '05-03': '憲法記念日',
    '05-04': 'みどりの日',
    '05-05': 'こどもの日',
    '05-06': '振替休日',
    '07-20': '海の日',
    '08-11': '山の日',
    '09-21': '敬老の日',
    '09-22': '国民の休日',
    '09-23': '秋分の日',
    '10-12': 'スポーツの日',
    '11-03': '文化の日',
    '11-23': '勤労感謝の日',
  },
  2027: {
    '01-01': '元日',
    '01-11': '成人の日',
    '02-11': '建国記念の日',
    '02-23': '天皇誕生日',
    '03-21': '春分の日',
    '03-22': '振替休日',
    '04-29': '昭和の日',
    '05-03': '憲法記念日',
    '05-04': 'みどりの日',
    '05-05': 'こどもの日',
    '07-19': '海の日',
    '08-11': '山の日',
    '09-20': '敬老の日',
    '09-23': '秋分の日',
    '10-11': 'スポーツの日',
    '11-03': '文化の日',
    '11-23': '勤労感謝の日',
  },
};

// Calendar facts and seasonal vocabulary. The 72 terms use a modern solar-longitude
// convention (5° per term), not observed local weather or a statutory calendar.
// The initial Jan 1 entry covers the carry-over term from the previous winter.
const SEASON_DATES = {
  2026: '0101 0105 0110 0115 0120 0125 0130 0204 0209 0214 0219 0223 0228 0305 0310 0315 0320 0326 0331 0405 0410 0415 0420 0425 0430 0505 0511 0516 0521 0526 0531 0606 0611 0616 0621 0626 0702 0707 0712 0717 0723 0728 0802 0807 0813 0818 0823 0828 0902 0907 0913 0918 0923 0928 1003 1008 1013 1018 1023 1028 1102 1107 1112 1117 1122 1127 1202 1207 1212 1217 1222 1227',
  2027: '0101 0105 0110 0115 0120 0125 0130 0204 0209 0214 0219 0224 0301 0306 0311 0316 0321 0326 0331 0405 0410 0415 0420 0425 0430 0506 0511 0516 0521 0526 0601 0606 0611 0616 0621 0627 0702 0707 0712 0718 0723 0728 0802 0808 0813 0818 0823 0828 0903 0908 0913 0918 0923 0928 1003 1008 1013 1018 1024 1029 1103 1108 1113 1117 1122 1127 1202 1207 1212 1217 1222 1227',
};
const SOLAR_TERMS =
  '小寒 大寒 立春 雨水 啓蟄 春分 清明 穀雨 立夏 小満 芒種 夏至 小暑 大暑 立秋 処暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至'.split(
    ' ',
  );
const SEASON_TERMS = [
  ['雪下出麦', 'ゆきくだりてむぎのびる', '雪の下で麦が芽を出し、春に向けて成長し始める季節。'],
  ['芹乃栄', 'せりすなわちさかう', '冷たい水辺でもセリが青々と育つ頃。'],
  ['水泉動', 'しみずあたたかをふくむ', '凍った大地の下で泉の水が動き始める頃。'],
  ['雉始雊', 'きじはじめてなく', '雄のキジが鳴き始め、春の気配を告げる頃。'],
  ['款冬華', 'ふきのはなさく', '土からフキノトウが顔をのぞかせる頃。'],
  ['水沢腹堅', 'さわみずこおりつめる', '厳しい寒さで沢の水も厚く凍る頃。'],
  ['鶏始乳', 'にわとりはじめてとやにつく', '日が伸び、鶏が卵を産み始めるとされた頃。'],
  ['東風解凍', 'はるかぜこおりをとく', '春を知らせる東風が寒さを和らげ、氷が解け始める頃。'],
  ['黄鶯睍睆', 'うぐいすなく', 'ウグイスのさえずりが聞こえ始める頃。'],
  ['魚上氷', 'うおこおりをいずる', '水面の氷が薄れ、魚の動きが目に入る頃。'],
  ['土脉潤起', 'つちのしょううるおいおこる', '雪が雨に変わり、乾いた土が水分を取り戻す頃。'],
  ['霞始靆', 'かすみはじめてたなびく', '暖かさとともに遠くの景色が霞むようになる頃。'],
  ['草木萌動', 'そうもくめばえいずる', '冬を越えた草木に新しい芽が現れる頃。'],
  ['蟄虫啓戸', 'すごもりむしとをひらく', '土の中で冬を越した虫たちが外に出始める頃。'],
  ['桃始笑', 'ももはじめてさく', '桃のつぼみがほどけ、花が咲き始める頃。'],
  ['菜虫化蝶', 'なむしちょうとなる', '春の蝶が羽化し、花の周りを飛び始める頃。'],
  ['雀始巣', 'すずめはじめてすくう', 'スズメが子育てに向けて巣作りを始める頃。'],
  ['桜始開', 'さくらはじめてひらく', '桜の花が開き、街や山に春の彩りが広がる頃。'],
  ['雷乃発声', 'かみなりすなわちこえをはっす', '春の空で雷が鳴り始めるとされた頃。'],
  ['玄鳥至', 'つばめきたる', '南の土地からツバメが渡ってくる頃。'],
  ['鴻雁北', 'こうがんきたへかえる', '冬を過ごした雁が北の繁殖地へ帰る頃。'],
  ['虹始見', 'にじはじめてあらわる', '春雨のあと、日差しの中に虹が見られる頃。'],
  ['葭始生', 'あしはじめてしょうず', '川辺のヨシに若い芽が伸び始める頃。'],
  ['霜止出苗', 'しもやんでなえいずる', '霜が減り、田畑の苗が育ちやすくなる頃。'],
  ['牡丹華', 'ぼたんはなさく', '牡丹が大きな花を開かせる頃。'],
  ['蛙始鳴', 'かわずはじめてなく', '田や池のカエルが鳴き始める頃。'],
  ['蚯蚓出', 'みみずいずる', '温まった土の中でミミズの活動が盛んになる頃。'],
  ['竹笋生', 'たけのこしょうず', '竹林からタケノコが伸びる頃。'],
  ['蚕起食桑', 'かいこおきてくわをはむ', '養蚕の季節、蚕が桑の葉を食べて育つ頃。'],
  ['紅花栄', 'べにばなさかう', '染料にも使われるベニバナが花を咲かせる頃。'],
  ['麦秋至', 'むぎのときいたる', '麦が黄金色に実り、収穫期を迎える頃。'],
  ['螳螂生', 'かまきりしょうず', 'カマキリの卵から幼虫が生まれる頃。'],
  [
    '腐草為蛍',
    'くされたるくさほたるとなる',
    '水辺でホタルの光が見られる頃。草が蛍になるという昔の見立て。',
  ],
  ['梅子黄', 'うめのみきばむ', '梅の実が熟し、黄色みを帯びる頃。'],
  ['乃東枯', 'なつかれくさかるる', '夏枯草（ウツボグサ）の花穂が枯れ始める頃。'],
  ['菖蒲華', 'あやめはなさく', 'アヤメの仲間が花を咲かせる頃。'],
  ['半夏生', 'はんげしょうず', '半夏と呼ばれるカラスビシャクが育つ頃。'],
  ['温風至', 'あつかぜいたる', '肌に暖かい風を感じ、夏の暑さが増す頃。'],
  ['蓮始開', 'はすはじめてひらく', '池のハスが早朝に花を開く頃。'],
  ['鷹乃学習', 'たかすなわちわざをならう', '若い鷹が飛ぶことや狩りを学ぶ頃。'],
  ['桐始結花', 'きりはじめてはなをむすぶ', '桐の花が終わり、実をつけ始める頃。'],
  ['土潤溽暑', 'つちうるおうてむしあつし', '湿った地面と夏の熱気で蒸し暑さが増す頃。'],
  ['大雨時行', 'たいうときどきふる', '夏の空からまとまった雨が降ることのある頃。'],
  ['涼風至', 'すずかぜいたる', '暑さの中にも時折涼しい風を感じる頃。'],
  ['寒蝉鳴', 'ひぐらしなく', '夕暮れにヒグラシの声が響く頃。'],
  ['蒙霧升降', 'ふかききりまとう', '朝夕の冷え込みで深い霧が立ちこめる頃。'],
  ['綿柎開', 'わたのはなしべひらく', 'ワタの実がはじけ、白い綿が姿を見せる頃。'],
  ['天地始粛', 'てんちはじめてさむし', '盛夏の勢いが落ち着き、秋の気配が広がる頃。'],
  ['禾乃登', 'こくものすなわちみのる', '稲などの穂が実り、収穫が近づく頃。'],
  ['草露白', 'くさのつゆしろし', '朝の草に露がつき、白く光って見える頃。'],
  ['鶺鴒鳴', 'せきれいなく', '水辺などでセキレイの声が聞こえる頃。'],
  ['玄鳥去', 'つばめさる', '子育てを終えたツバメが南へ渡る頃。'],
  ['雷乃収声', 'かみなりすなわちこえをおさむ', '夏の雷が少なくなり、秋の空に変わる頃。'],
  ['蟄虫坏戸', 'むしかくれてとをふさぐ', '虫たちが寒さに備え、土やすき間に身を隠す頃。'],
  ['水始涸', 'みずはじめてかるる', '稲の収穫に備えて田の水を落とす頃。'],
  ['鴻雁来', 'こうがんきたる', '北から雁が渡ってきて越冬を始める頃。'],
  ['菊花開', 'きくのはなひらく', '秋の庭に菊の花が咲きそろう頃。'],
  ['蟋蟀在戸', 'きりぎりすとにあり', 'コオロギなどの秋の虫が家の近くで鳴く頃。'],
  ['霜始降', 'しもはじめてふる', '冷えた朝、地面や草に初霜が見られる頃。'],
  ['霎時施', 'こさめときどきふる', '短い時雨が通り過ぎ、晩秋が深まる頃。'],
  ['楓蔦黄', 'もみじつたきばむ', 'カエデやツタの葉が色づく頃。'],
  ['山茶始開', 'つばきはじめてひらく', 'サザンカが花を咲かせ、冬の庭を彩る頃。'],
  ['地始凍', 'ちはじめてこおる', '冷たい朝に土の表面が凍り始める頃。'],
  ['金盞香', 'きんせんかさく', '水仙の花が咲き、香りを漂わせる頃。'],
  ['虹蔵不見', 'にじかくれてみえず', '日差しが弱まり、虹を見る機会が減る頃。'],
  ['朔風払葉', 'きたかぜこのはをはらう', '冷たい北風が枝から木の葉を落とす頃。'],
  ['橘始黄', 'たちばなはじめてきばむ', '橘など柑橘の実が黄色く色づく頃。'],
  ['閉塞成冬', 'そらさむくふゆとなる', '空が重く曇り、本格的な冬が訪れる頃。'],
  ['熊蟄穴', 'くまあなにこもる', '熊が寒さをしのぐため冬ごもりに入る頃。'],
  ['鱖魚群', 'さけのうおむらがる', 'サケが産卵のため川を遡る姿を季節に重ねた頃。'],
  ['乃東生', 'なつかれくさしょうず', '冬の寒さの中で夏枯草が芽を出すとされた頃。'],
  ['麋角解', 'さわしかのつのおつる', '大きな鹿の角が落ちるという昔の季節の見立て。'],
];
// NAOJ published conjunction dates/times (JST). Winter-solstice lunation is lunar month 11;
// the 2026 and 2027 lunar years have no intercalary month within this supported range.
const LUNAR_STARTS = [
  ['2025-12-20T10:43', 11],
  ['2026-01-19T04:52', 12],
  ['2026-02-17T21:01', 1],
  ['2026-03-19T10:23', 2],
  ['2026-04-17T20:52', 3],
  ['2026-05-17T05:01', 4],
  ['2026-06-15T11:54', 5],
  ['2026-07-14T18:44', 6],
  ['2026-08-13T02:37', 7],
  ['2026-09-11T12:27', 8],
  ['2026-10-11T00:50', 9],
  ['2026-11-09T16:02', 10],
  ['2026-12-09T09:52', 11],
  ['2027-01-08T05:24', 12],
  ['2027-02-07T00:56', 1],
  ['2027-03-08T18:29', 2],
  ['2027-04-07T08:51', 3],
  ['2027-05-06T19:59', 4],
  ['2027-06-05T04:40', 5],
  ['2027-07-04T12:02', 6],
  ['2027-08-02T19:05', 7],
  ['2027-09-01T02:41', 8],
  ['2027-09-30T11:36', 9],
  ['2027-10-29T22:37', 10],
  ['2027-11-28T12:24', 11],
  ['2027-12-28T05:12', 12],
];
const MOON_PHASE_DAYS = {
  2026: {
    上弦: '0126 0224 0326 0424 0523 0622 0721 0820 0919 1019 1117 1217',
    満月: '0103 0202 0303 0402 0502 0531 0630 0729 0828 0927 1026 1124 1224',
    下弦: '0111 0209 0311 0410 0510 0608 0708 0806 0904 1003 1102 1201 1231',
  },
  2027: {
    上弦: '0116 0214 0316 0414 0513 0611 0711 0809 0908 1007 1106 1206',
    満月: '0122 0221 0322 0421 0520 0619 0719 0817 0916 1015 1114 1214',
    下弦: '0129 0228 0330 0429 0528 0627 0727 0825 0923 1023 1121 1220',
  },
};
const STEMS = '甲乙丙丁戊己庚辛壬癸';
const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
const ROKUYO = ['大安', '赤口', '先勝', '友引', '先負', '仏滅'];
const CHOKU = '建 除 満 平 定 執 破 危 成 納 開 閉'.split(' ');
const LUNAR_MANSIONS =
  '角 亢 氐 房 心 尾 箕 斗 牛 女 虚 危 室 壁 奎 婁 胃 昴 畢 觜 参 井 鬼 柳 星 張 翼 軫'.split(' ');
const MANBAI_BRANCHES = [
  '亥子',
  '卯子',
  '丑午',
  '酉寅',
  '子卯',
  '卯辰',
  '巳午',
  '酉午',
  '子未',
  '卯申',
  '酉午',
  '酉戌',
];
const JAPANESE_MONTHS = '睦月 如月 弥生 卯月 皐月 水無月 文月 葉月 長月 神無月 霜月 師走'.split(
  ' ',
);
const FIXED_OBSERVANCES = {
  '0101': '三が日',
  '0102': '三が日・書き初め・初夢',
  '0103': '三が日',
  '0107': '人日の節句（七草）',
  '0303': '上巳の節句（ひな祭り）',
  '0505': '端午の節句',
  '0707': '七夕の節句',
  '0909': '重陽の節句',
  1231: '大晦日',
};
const SEASONAL_OBSERVANCES = {
  2026: {
    '0117': '冬の土用入り',
    '0203': '節分',
    '0317': '春の彼岸入り',
    '0417': '春の土用入り',
    '0502': '八十八夜',
    '0611': '入梅',
    '0702': '半夏生',
    '0720': '夏の土用入り',
    '0901': '二百十日',
    '0920': '秋の彼岸入り',
    1020: '秋の土用入り',
  },
  2027: {
    '0117': '冬の土用入り',
    '0203': '節分',
    '0318': '春の彼岸入り',
    '0417': '春の土用入り',
    '0502': '八十八夜',
    '0611': '入梅',
    '0702': '半夏生',
    '0720': '夏の土用入り',
    '0901': '二百十日',
    '0920': '秋の彼岸入り',
    1021: '秋の土用入り',
  },
};
// Brief cultural explanations for the expandable calendar guide. These are not predictions.
const ROKUYO_GUIDE = {
  大安: ['たいあん／だいあん', '祝い事に向くとされてきた日。'],
  赤口: ['しゃっこう', '祝い事を控え、正午ごろは吉とされた日。'],
  先勝: ['せんしょう', '早めに動くことや午前が吉とされた日。'],
  友引: ['ともびき', '慶事に用いられ、葬儀は避ける習慣がある日。'],
  先負: ['せんぷ', '急がず穏やかに過ごし、午後が吉とされた日。'],
  仏滅: ['ぶつめつ', '昔の暦では祝い事を控えるとされた日。'],
};
const CHOKU_GUIDE = {
  建: ['たつ', '建てる・物事を始めることを表す。'],
  除: ['のぞく', '災いなどを取り除くことを表す。'],
  満: ['みつ', '物事が満ちることを表す。'],
  平: ['たいら', '物事が平らに整うことを表す。'],
  定: ['さだん', '物事を決め、定めることを表す。'],
  執: ['とる', '物事を執り行うことを表す。'],
  破: ['やぶる', '物事を破ることを表す。'],
  危: ['あやぶ', '危うさに気をつける意味の暦注。'],
  成: ['なる', '物事が成ることを表す。'],
  納: ['おさん', '物事を納めることを表す（収とも書く）。'],
  開: ['ひらく', '物事を開くことを表す。'],
  閉: ['とづ', '物事を閉じることを表す。'],
};
const STEM_READINGS =
  'きのえ きのと ひのえ ひのと つちのえ つちのと かのえ かのと みずのえ みずのと'.split(' ');
const BRANCH_READINGS = 'ね うし とら う たつ み うま ひつじ さる とり いぬ い'.split(' ');
const BRANCH_ICONS = ['🐭', '🐮', '🐯', '🐰', '🐉', '🐍', '🐴', '🐏', '🐵', '🐓', '🐕', '🐗'];
const MANSION_READINGS =
  'かく こう てい ぼう しん び き と ぎゅう じょ きょ き しつ へき けい ろう い ぼう ひつ し しん せい き りゅう せい ちょう よく しん'.split(
    ' ',
  );
const MONTH_READINGS =
  'むつき きさらぎ やよい うづき さつき みなづき ふみづき はづき ながつき かんなづき しもつき しわす'.split(
    ' ',
  );
const CUSTOM_GUIDE = {
  寅の日: ['とらのひ', '十二支の寅にあたる日。金運や旅立ちに結び付ける伝承がある。'],
  巳の日: ['みのひ', '十二支の巳にあたる日。弁財天と結び付けられてきた。'],
  己巳の日: ['つちのとみのひ', '60日周期の己巳にあたる日。弁財天にゆかりのある縁日。'],
  一粒万倍日: [
    'いちりゅうまんばいび',
    '一粒の種が多く実るというたとえから、物事の始まりに結び付ける暦注。',
  ],
  天赦日: ['てんしゃにち', '天が万物を許すという伝承に由来する吉日の一つ。'],
  不成就日: ['ふじょうじゅび', '物事の成就に向かないとされた伝統的な暦注。'],
  天恩日: ['てんおんにち', '天の恵みを受ける日として、慶事に良いとされた。'],
  重日: ['じゅうにち', '出来事が重なるという伝承に基づく巳の日・亥の日。'],
};
const OBSERVANCE_GUIDE = {
  三が日: ['さんがにち', '1月1日から3日までの新年を祝う期間。', '🎍'],
  書き初め: ['かきぞめ', '年が明けて初めて書道をする正月の習慣。', '🖌️'],
  初夢: ['はつゆめ', '新年に見る最初の夢を大切にする習慣。', '💭'],
  '人日の節句（七草）': ['じんじつのせっく', '七草がゆを食べ、無病息災を願う行事。', '🌱'],
  '上巳の節句（ひな祭り）': [
    'じょうしのせっく',
    'ひな人形を飾り、子どもの健やかな成長を願う行事。',
    '🎎',
  ],
  端午の節句: ['たんごのせっく', 'こいのぼりなどを飾り、子どもの成長を願う行事。', '🎏'],
  七夕の節句: ['たなばたのせっく', '星にちなんだ伝説や短冊に願いを書く行事。', '🎋'],
  重陽の節句: ['ちょうようのせっく', '菊を用いて長寿を願う五節句の一つ。', '🌼'],
  大晦日: ['おおみそか', '一年の最後の日。年越しの準備をする。', '🔔'],
  節分: ['せつぶん', '立春の前日。豆まきなどで福を願う行事。', '🫘'],
  八十八夜: ['はちじゅうはちや', '立春から数えて88日目。農作業の季節の目安。', '🍃'],
  入梅: ['にゅうばい', '暦で梅雨の時期に入る目安の日。実際の梅雨入りとは異なる。', '☔'],
  半夏生: ['はんげしょう', '夏の農作業の区切りとされた雑節。', '🌿'],
  二百十日: ['にひゃくとおか', '立春から数えて210日目。風雨に備える農事の目安。', '🌾'],
};
const KOYOMI_SOURCE = 'https://eco.mtk.nao.ac.jp/koyomi/yoko/';
const TRADITION_SOURCE = 'https://www.ndl.go.jp/koyomi/chapter3/';
const SEASON_SOURCE = 'https://www.koyomi8.com/sub/72kou.html';

// Precision-first topic rules: specific terms plus a meaningful event, not the page order.
const TOPICS = [
  [
    '宇宙・天文',
    /天文|惑星|小惑星|彗星|恒星|銀河|超新星|宇宙|衛星|探査機|望遠鏡|月面|ブラックホール/,
    'space',
  ],
  ['物理学・化学', /物理|化学|量子|元素|分子|原子|放射線|核融合|核分裂|レーザー|周期表/, 'science'],
  [
    '生物学・自然科学',
    /生物学|遺伝|DNA|ゲノム|細胞|進化|化石|恐竜|地質|微生物|生態|標本|科学/,
    'nature',
  ],
  [
    '医学・医療',
    /医学|医療|ワクチン|治療|手術|抗生物質|ペニシリン|臓器移植|病原体|感染症|病院/,
    'health',
  ],
  [
    '電気・エネルギー',
    /電気|電力|発電|送電|電池|蓄電|電磁|交流|直流|変電|原子炉|太陽光|風力|エネルギー/,
    'energy',
  ],
  [
    '発明・技術革新',
    /発明|技術革新|特許|実用化|蒸気機関|エンジン|電話|無線|印刷機|ロボット|半導体|トランジスタ/,
    'tech',
  ],
  [
    '建築・土木・インフラ',
    /建築|土木|インフラ|上下水道|水道|下水|ダム|トンネル|橋梁|架橋|道路|都市計画|耐震/,
    'infra',
  ],
  [
    'コンピューター・AI',
    /コンピュータ|人工知能|(?:^|[^A-Za-z])AI(?:[^A-Za-z]|$)|インターネット|プログラム|ソフトウェア|電子計算機|マイクロプロセッサ/,
    'tech',
  ],
  [
    '地理・探検・新発見',
    /探検|南極|北極|大陸|地図|航海|遠征|島を発見|登頂|地理|新大陸|海底探査/,
    'earth',
  ],
  [
    '自然災害・環境',
    /地震|津波|噴火|台風|洪水|気候|環境|公害|温暖化|自然災害|地滑り|絶滅危惧|自然保護/,
    'earth',
  ],
  [
    '交通・鉄道・航空',
    /鉄道|新幹線|地下鉄|航空|飛行機|飛行船|空港|列車|自動車|旅客機|高速道路|航路|初飛行/,
    'travel',
  ],
  [
    '建造物・施設の完成',
    /建造物|建築物|高層ビル|タワー|施設|博物館|美術館|図書館|水族館|植物園|研究所|大橋|灯台|競技場|ビル|駅舎/,
    'infra',
  ],
  [
    '料理・食文化',
    /料理|食文化|食品|食材|調理|レシピ|食事|即席麺|ラーメン|カレー|寿司|パン|菓子|醸造|発酵/,
    'food',
  ],
  [
    '動物・植物',
    /動物|植物|野鳥|鳥類|哺乳類|爬虫類|魚類|昆虫|クジラ|パンダ|桜|動物園|新種|品種/,
    'nature',
  ],
  ['祝日・記念日', /記念日|祝日|国際デー|世界.+の日|国際.+の日|の日(?:（|$)/, 'calendar'],
  [
    '珍事件・面白い雑学',
    /珍事件|珍現象|珍しい|世界記録|ギネス|史上初|世界初|史上最|世界最/,
    'spark',
  ],
  [
    '経済・産業',
    /経済|産業|工業|製造|通貨|紙幣|貨幣|証券取引所|金融|貿易|中央銀行|量産|市場|新製品/,
    'economy',
  ],
  [
    '法律・政治・行政',
    /法律|法案|法令|憲法|条例|条約|行政|地方自治|制度改革|選挙制度|国民投票|省庁|施行|法改正/,
    'civic',
  ],
];
const EVENT_SIGNAL =
  /発見|発明|開発|実験|試験|観測|解明|発表|完成|竣工|開通|開業|開館|開設|創設|設立|開場|就航|飛行|打ち上げ|着陸|到達|登頂|発生|噴火|襲来|導入|制定|公布|施行|採択|成立|発効|発売|販売開始|製造開始|稼働|運転開始|供用開始|初めて|史上初|世界初|世界記録|認定|保護|指定/;
const MILESTONE = /世界初|史上初|初めて|初の|発見|発明|解明|実用化|世界記録|制定|完成|開通|着陸/;
const LOW_INTEREST =
  /即位|退位|戴冠|教皇|法王|皇帝|王位継承|生誕|死去|没年|歳旦祭|修正会|命日|忌日|テロ|銃撃|襲撃|虐殺/;

export function classifyFact(value, section = 'history') {
  if (
    typeof value !== 'string' ||
    value.length < 5 ||
    value.length > 180 ||
    /[{}<>\[\]]/.test(value)
  )
    return null;
  const normalized = value.normalize('NFKC');
  if (LOW_INTEREST.test(normalized)) return null;
  const anniversary = section === 'anniversaries';
  if (!anniversary && !EVENT_SIGNAL.test(normalized)) return null;
  const matches = TOPICS.filter(
    ([label, pattern]) => pattern.test(normalized) && (anniversary || label !== '祝日・記念日'),
  );
  const broad = ['発明・技術革新', '祝日・記念日', '珍事件・面白い雑学'];
  const match = matches.find(([label]) => !broad.includes(label)) ?? matches[0];
  if (!match) return null;
  if (match[0] === '祝日・記念日' && !/記念日|国際デー|世界.+の日|国際.+の日/.test(normalized))
    return null;
  const [label, , icon] = match;
  // Prefer specific subjects and more significant milestones to generic anniversaries.
  const score = (label === '祝日・記念日' ? 2 : 4) + (MILESTONE.test(normalized) ? 3 : 0);
  return { text: value, label, icon, score, anniversary };
}

export function selectFacts(sections, holiday = null) {
  const facts = [];
  const seen = new Set();
  for (const section of ['history', 'anniversaries']) {
    for (const value of sections?.[section] ?? []) {
      const fact = classifyFact(value, section);
      if (!fact) continue;
      const key = value.normalize('NFKC').replace(/[\s　。．、,]/g, '');
      // Holiday is already shown in the authoritative calendar banner.
      if (holiday && section === 'anniversaries' && value.startsWith(holiday)) continue;
      if (seen.has(key)) continue;
      seen.add(key);
      facts.push(fact);
    }
  }
  facts.sort((a, b) => b.score - a.score);
  // Avoid a single subject dominating the initial shortlist.
  const shortlist = [];
  const remaining = [];
  const counts = new Map();
  for (const fact of facts) {
    const count = counts.get(fact.label) ?? 0;
    if (count < 2) {
      shortlist.push(fact);
      counts.set(fact.label, count + 1);
    } else {
      remaining.push(fact);
    }
  }
  return [...shortlist, ...remaining].slice(0, 12);
}

export function todayDate(now = Date.now()) {
  return new Date(now + 9 * 3600000).toISOString().slice(0, 10);
}
// 2027年の編集データを優先し、他年に移し替えない（移動祝日・行事を含む）。
export function annualEventsFor(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.slice(0, 4) !== DAILY_EVENT_YEAR) return null;
  return DAILY_EVENTS[date.slice(5)] ?? null;
}

export function eventDatePresentation(date) {
  const weekday = new Date(date + 'T00:00:00Z').getUTCDay();
  return { weekday, text: dayTitle(date) + ' ' + '日月火水木金土'[weekday] + '曜日' };
}

export function holidayFor(date) {
  return HOLIDAYS[date.slice(0, 4)]?.[date.slice(5)] ?? null;
}
// All inputs are JST civil dates; UTC midnight is used only for integer date arithmetic.
function calendarDay(date) {
  return Date.parse(date + 'T00:00:00Z') / 86400000;
}
function modulo(value, period) {
  return ((value % period) + period) % period;
}
// Stable atlas tile numbering follows the 72 traditional names, not the current date.
// The final files are individual square WebP thumbnails so only today's tile is loaded.
export function seasonArtFor(name) {
  const index = SEASON_TERMS.findIndex(([term]) => term === name);
  return index < 0 ? null : 'assets/home-koyomi/season-' + String(index).padStart(2, '0') + '.webp';
}
export function calendarFor(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const year = Number(date.slice(0, 4));
  const dates = SEASON_DATES[year]?.split(' ');
  const dayNumber = calendarDay(date);
  if (
    !dates ||
    !Number.isFinite(dayNumber) ||
    new Date(dayNumber * 86400000).toISOString().slice(0, 10) !== date
  )
    return null;
  const key = date.slice(5).replace('-', '');
  const index = dates.findLastIndex((start) => start <= key);
  const solarIndex = modulo(Math.floor((index - 1) / 3), 24);
  const [name, reading, description] = SEASON_TERMS[index];
  // Jan 2 2027 is 辛巳 (17 in the 60-day cycle) and 柳 (23 in the 28-day cycle).
  const elapsed = dayNumber - calendarDay('2027-01-02');
  const cycle = modulo(17 + elapsed, 60);
  const branchIndex = cycle % 12;
  const branch = BRANCHES[branchIndex];
  const stem = STEMS[cycle % 10];
  const monthBranch = modulo(Math.floor(solarIndex / 2) + 1, 12);
  const lunarStart = LUNAR_STARTS.findLast(([start]) => start.slice(0, 10) <= date);
  const lunarMonth = lunarStart[1];
  const lunarDay = dayNumber - calendarDay(lunarStart[0].slice(0, 10)) + 1;
  const noon = Date.parse(date + 'T12:00:00+09:00');
  const lastConjunction = LUNAR_STARTS.findLast(
    ([start]) => Date.parse(start + ':00+09:00') <= noon,
  );
  const moonAge = (noon - Date.parse(lastConjunction[0] + ':00+09:00')) / 86400000;
  const moonPhase =
    lunarDay === 1
      ? '新月'
      : (Object.entries(MOON_PHASE_DAYS[year]).find(([, days]) =>
          days.split(' ').includes(key),
        )?.[0] ?? '');
  const customs = [];
  if (branch === '寅') customs.push('寅の日');
  if (branch === '巳') customs.push(stem === '己' ? '己巳の日' : '巳の日');
  if (MANBAI_BRANCHES[monthBranch].includes(branch)) customs.push('一粒万倍日');
  if ([14, 30, 44, 0][Math.floor(modulo(monthBranch - 2, 12) / 3)] === cycle)
    customs.push('天赦日');
  const notFulfilled = [3, 2, 1, 4, 5, 6][(lunarMonth - 1) % 6];
  if (lunarDay >= notFulfilled && (lunarDay - notFulfilled) % 8 === 0) customs.push('不成就日');
  if ([0, 1, 2, 3, 4, 15, 16, 17, 18, 19, 45, 46, 47, 48, 49].includes(cycle))
    customs.push('天恩日');
  if (branch === '巳' || branch === '亥') customs.push('重日');
  return {
    solar: SOLAR_TERMS[solarIndex],
    part: ['初候', '次候', '末候'][modulo(index - 1, 3)],
    name,
    reading,
    description,
    lunar: lunarMonth + '月' + lunarDay + '日',
    rokuyo: ROKUYO[(lunarMonth + lunarDay) % 6],
    zodiac: stem + branch,
    yearZodiac: STEMS[modulo(year - 4, 10)] + BRANCHES[modulo(year - 4, 12)],
    monthName: JAPANESE_MONTHS[Number(date.slice(5, 7)) - 1],
    choku: CHOKU[modulo(branchIndex - monthBranch, 12)],
    mansion: LUNAR_MANSIONS[modulo(23 + elapsed, 28)] + '宿',
    moon: (moonPhase ? moonPhase + ' · ' : '') + '月齢 ' + moonAge.toFixed(1),
    customs,
    observances: [FIXED_OBSERVANCES[key], SEASONAL_OBSERVANCES[year][key]].filter(Boolean),
  };
}

// The same calculated daily values feed both the compact labels and the detailed guide.
export function calendarDetailsFor(calendar) {
  const readingFor = (zodiac) =>
    STEM_READINGS[STEMS.indexOf(zodiac[0])] + BRANCH_READINGS[BRANCHES.indexOf(zodiac[1])];
  const zodiacIcon = (zodiac) => BRANCH_ICONS[BRANCHES.indexOf(zodiac[1])];
  const entry = (value, [reading, description]) => ({ value, reading, description });
  const card = (label, icon, entries) => ({ label, icon, entries });
  const moonAge = Number(calendar.moon.match(/月齢 ([\d.]+)/)[1]);
  // Approximate phase pictogram, not a computed illuminated fraction or an observation.
  const moonIcon = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'][
    Math.round((moonAge / 29.53) * 8) % 8
  ];
  const cards = [
    card('六曜（ろくよう）', '📜', [entry(calendar.rokuyo, ROKUYO_GUIDE[calendar.rokuyo])]),
    card('旧暦（きゅうれき）', '📅', [
      entry(calendar.lunar, ['', '月の満ち欠けと季節を基にした昔の暦での日付。']),
    ]),
    card('日干支（ひのえと）', zodiacIcon(calendar.zodiac), [
      entry(calendar.zodiac, [
        readingFor(calendar.zodiac),
        '十干と十二支を組み合わせた60日周期の日の名前。',
      ]),
    ]),
    card('十二直（じゅうにちょく）', '⚖️', [entry(calendar.choku, CHOKU_GUIDE[calendar.choku])]),
    card('二十八宿（にじゅうはっしゅく）', '✨', [
      entry(calendar.mansion, [
        MANSION_READINGS[LUNAR_MANSIONS.indexOf(calendar.mansion.slice(0, -1))] + 'しゅく',
        '古代中国の星座に由来し、暦注として28日周期で割り当てられる名前。',
      ]),
    ]),
    card('和風月名・年干支', zodiacIcon(calendar.yearZodiac), [
      entry(calendar.monthName + '・' + calendar.yearZodiac, [
        MONTH_READINGS[JAPANESE_MONTHS.indexOf(calendar.monthName)] +
          '・' +
          readingFor(calendar.yearZodiac),
        '現在の暦の月に当てた和風月名と、元日区切りの年の干支。',
      ]),
    ]),
    card('月齢（げつれい）', moonIcon, [
      entry(calendar.moon.replace('月齢 ', ''), [
        '',
        '新月から日本時間正午までの経過日数。月の絵は満ち欠けの目安。',
      ]),
    ]),
  ];
  if (calendar.customs.length)
    cards.push(
      card(
        '暦注・選日（せんじつ）',
        '☀️',
        calendar.customs.map((value) => entry(value, CUSTOM_GUIDE[value])),
      ),
    );
  if (calendar.observances.length) {
    const values = calendar.observances.flatMap((value) => value.split('・'));
    const guide = (value) => {
      if (value.endsWith('土用入り'))
        return ['どよういり', '季節が切り替わる前の土用の始まり。', '🍂'];
      if (value.endsWith('彼岸入り'))
        return ['ひがんいり', '春分・秋分を中心とした彼岸の始まり。', '🌸'];
      return OBSERVANCE_GUIDE[value];
    };
    cards.push(
      card(
        '年中行事・雑節',
        guide(values[0])[2],
        values.map((value) => entry(value, guide(value))),
      ),
    );
  }
  return cards;
}

function dayTitle(date) {
  return Number(date.slice(5, 7)) + '月' + Number(date.slice(8)) + '日';
}
export function parseDatePage(wikitext) {
  const sections = { history: [], science: [], birthdays: [], anniversaries: [] };
  let section = '';
  for (const line of wikitext.split(/\r?\n/)) {
    const heading = /^==\s*([^=]+?)\s*==\s*$/.exec(line);
    if (heading) {
      section = /できごと|出来事/.test(heading[1])
        ? 'history'
        : /誕生日/.test(heading[1])
          ? 'birthdays'
          : /記念日|年中行事/.test(heading[1])
            ? 'anniversaries'
            : '';
      continue;
    }
    if (!section || !/^\*\s+/.test(line)) continue;
    const value = line
      .replace(/^\*\s+/, '')
      .replace(/<ref\b[^>]*>[\s\S]*?<\/ref\s*>|<ref\b[^>]*\/\s*>/gi, '')
      .replace(/\[\[(?:[^\]|]+\|)?([^\]|]+)\]\]/g, '$1')
      .replace(/'{2,5}/g, '')
      .replace(/<!--.*?-->/g, '')
      .trim();
    // Refuse uncertain/complex markup rather than publish malformed text.
    if (/[{}<>\[\]]/.test(value) || value.length < 5 || value.length > 180) continue;
    // Keep a bounded public-text cache; scan past the first entries.
    if (sections[section].length < 3 || (section !== 'birthdays' && classifyFact(value, section)))
      sections[section].push(value);
    if (
      section === 'history' &&
      /科学|宇宙|電気|発明|物理|化学|工学|観測|天文|技術|発見/.test(value) &&
      sections.science.length < 2
    )
      sections.science.push(value);
  }
  // Keep the most relevant entries if an unusually long page exceeds the cache limit.
  for (const key of ['history', 'anniversaries']) {
    const first = sections[key].slice(0, 3);
    const rest = sections[key].slice(3);
    rest.sort((a, b) => classifyFact(b, key).score - classifyFact(a, key).score);
    sections[key] = [...first, ...rest.slice(0, 197)];
  }
  return sections;
}
export function dateRequest(date) {
  const url = new URL('https://ja.wikipedia.org/w/api.php');
  url.search = new URLSearchParams({
    action: 'parse',
    page: dayTitle(date),
    prop: 'wikitext|revid',
    format: 'json',
    formatversion: '2',
    origin: '*',
  });
  return url.href;
}
function sourceLink(url, label) {
  const link = document.createElement('a');
  link.href = url;
  link.textContent = label;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}
const ICONS = {
  calendar:
    '<rect x="5" y="8" width="30" height="27" rx="5" fill="#f5ede0"/><path d="M5 14h30v-3a3 3 0 0 0-3-3H8a3 3 0 0 0-3 3z" fill="#d76555"/><path d="M12 5v7M28 5v7" stroke="#495468" stroke-width="3" stroke-linecap="round"/><path d="m15 24 4 4 8-9" fill="none" stroke="#3c937d" stroke-width="3" stroke-linecap="round"/>',
  newyear:
    '<circle cx="20" cy="13" r="9" fill="#dc7259"/><path d="M2 34 18 10l22 24Z" fill="#648fa9"/><path d="m11 22 7-12 11 12-5-2-5 3-4-3Z" fill="#fff7e7"/><path d="M4 35h32" stroke="#d2a65d" stroke-width="3" stroke-linecap="round"/>',
  sea: '<circle cx="28" cy="11" r="6" fill="#f0be64"/><path d="M3 24q8-10 17 0t17 0v8H3Z" fill="#5da6c3"/><path d="M3 31q8-9 17 0t17 0" fill="none" stroke="#286b99" stroke-width="4" stroke-linecap="round"/>',
  mountain:
    '<path d="m2 34 14-24 10 16 5-9 8 17Z" fill="#5c9d83"/><path d="m10 20 6-10 6 10-6-3Z" fill="#e7eee9"/><circle cx="30" cy="8" r="5" fill="#e5af60"/>',
  nature:
    '<path d="M20 34V19" stroke="#67523c" stroke-width="3" stroke-linecap="round"/><path d="M20 24C6 25 5 10 7 8c11 0 15 6 13 16ZM20 21C20 8 33 4 35 7c1 12-5 17-15 14Z" fill="#70ad79"/>',
  children:
    '<path d="M8 6v30" stroke="#66584c" stroke-width="3"/><path d="M10 8h25l-6 7 6 7H10Z" fill="#d16f5d"/><circle cx="15" cy="15" r="2.5" fill="#fff6de"/><path d="M10 25h18l-4 5 4 5H10Z" fill="#71a5c9"/>',
  book: '<path d="M20 11q-7-6-16-4v25q9-2 16 4 7-6 16-4V7q-9-2-16 4Z" fill="#d4a765"/><path d="M20 11v25M8 15l8 3m-8 3 8 3m8-6 8-3m-8 9 8-3" fill="none" stroke="#fff3da" stroke-width="2" stroke-linecap="round"/>',
  spring:
    '<path d="M20 33v-7" stroke="#78a578" stroke-width="3"/><g fill="#d68b9b"><ellipse cx="20" cy="11" rx="6" ry="9"/><ellipse cx="29" cy="18" rx="8" ry="6"/><ellipse cx="25" cy="27" rx="6" ry="8"/><ellipse cx="12" cy="24" rx="7" ry="6"/><ellipse cx="11" cy="14" rx="7" ry="6"/></g><circle cx="20" cy="19" r="5" fill="#eec673"/>',
  autumn:
    '<path d="M20 36V21" stroke="#826044" stroke-width="2"/><path d="M20 3l5 10 9-4-3 10 7 5-15 7-3-7-3 7-15-7 7-5-3-10 9 4Z" fill="#c98043"/>',
  flag: '<path d="M8 5v30" stroke="#657287" stroke-width="3" stroke-linecap="round"/><rect x="10" y="7" width="25" height="18" rx="2" fill="#f8f5e9"/><circle cx="22.5" cy="16" r="5.5" fill="#ce6758"/>',
  adult:
    '<path d="m4 15 16-8 16 8-16 8Z" fill="#678ca8"/><path d="M10 19v9q10 8 20 0v-9" fill="#536d88"/><path d="M35 15v12" stroke="#d6a75c" stroke-width="2"/>',
  heart:
    '<path d="M20 33 5 18C-1 6 12 3 20 13 28 3 41 6 35 18Z" fill="#cb7984"/><path d="m13 20 4 4 9-10" fill="none" stroke="#fff5e9" stroke-width="2.5" stroke-linecap="round"/>',
  sport:
    '<circle cx="23" cy="8" r="4" fill="#d7985d"/><path d="m20 14 6 7 9-3m-14-4-8 9-9 1m17-10-2 12-8 9m8-9 10 8" fill="none" stroke="#609d87" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  work: '<rect x="6" y="14" width="28" height="20" rx="4" fill="#c3905c"/><path d="M14 14V9h12v5" fill="none" stroke="#657287" stroke-width="3"/><path d="M6 23h28" stroke="#f3d2a7" stroke-width="3"/><rect x="17" y="21" width="6" height="5" rx="1" fill="#657287"/>',
  rest: '<path d="M4 25h32v9H4Z" fill="#7fa6bc"/><path d="M7 9v24M34 21v12" stroke="#52677c" stroke-width="4" stroke-linecap="round"/><rect x="10" y="16" width="10" height="8" rx="3" fill="#e6e9e1"/><path d="M20 16h12v10H20Z" fill="#89b4a2"/>',
};
export function calendarIcon(holiday, date) {
  const special = {
    元日: 'newyear',
    成人の日: 'adult',
    建国記念の日: 'flag',
    天皇誕生日: 'flag',
    昭和の日: 'flag',
    敬老の日: 'heart',
    スポーツの日: 'sport',
    勤労感謝の日: 'work',
    海の日: 'sea',
    山の日: 'mountain',
    みどりの日: 'nature',
    こどもの日: 'children',
    文化の日: 'book',
    憲法記念日: 'book',
    春分の日: 'spring',
    秋分の日: 'autumn',
    振替休日: 'rest',
    国民の休日: 'rest',
  };
  if (holiday) return special[holiday] ?? 'calendar';
  const weekday = new Date(date + 'T00:00:00Z').getUTCDay();
  return weekday === 0 || weekday === 6 ? 'rest' : 'calendar';
}
function calendarArt(icon) {
  const badge = document.createElement('span');
  badge.className = 'nx-today-art';
  badge.setAttribute('aria-hidden', 'true');
  badge.innerHTML = '<svg viewBox="0 0 40 40" focusable="false">' + ICONS[icon] + '</svg>';
  return badge;
}
const TOPIC_SYMBOL = {
  space: '✦',
  science: '⚗',
  nature: '❋',
  health: '+',
  energy: 'ϟ',
  tech: '⌘',
  infra: '▥',
  earth: '◎',
  travel: '↗',
  food: '♨',
  calendar: '▦',
  spark: '✧',
  economy: '↗',
  civic: '§',
};
// Keep layout and icon artwork in the existing cached module so HOME/SW shared files need no edit.
const TODAY_STYLE = `
#homeTodayFacts { min-width: 0; overflow-wrap: anywhere; }
#homeTodayFacts [hidden] { display:none !important; }
#homeTodayFacts .nx-today-header { display:flex; align-items:baseline; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:12px; }
#homeTodayFacts .nx-today-header h2 { margin:0; font-size:16px; }
#homeTodayFacts .nx-today-date { font-size:12px; font-weight:600; white-space:nowrap; color:var(--mut,#526272); }
#homeTodayFacts .nx-today-date > span { color:var(--mut,#526272); }
#homeTodayFacts .nx-today-date[data-weekday="6"] { color:#2365ad; color:light-dark(#2365ad,#93c5fd); }
#homeTodayFacts .nx-today-date[data-weekday="0"] { color:#bd263a; color:light-dark(#bd263a,#ffa3af); }
#homeTodayFacts .nx-day-events { margin:0 0 12px; }
#homeTodayFacts .nx-day-event { display:grid; grid-template-columns:clamp(68px,22vw,100px) minmax(0,1fr); gap:12px; align-items:center; padding:4px 0 12px; min-width:0; }
#homeTodayFacts .nx-day-event-art { display:block; width:100%; aspect-ratio:1; background-size:400% 400%; background-repeat:no-repeat; background-color:var(--field,#f5f7fa); border-radius:12px; }
#homeTodayFacts .nx-day-event-body { min-width:0; }
#homeTodayFacts .nx-day-event-category { font-size:11px; color:var(--mut,#526272); line-height:1.4; }
#homeTodayFacts .nx-day-event-title { display:block; font-size:16px; line-height:1.45; margin:3px 0 4px; color:var(--txt,currentColor); }
#homeTodayFacts .nx-day-event-description { font-size:13px; line-height:1.6; margin:0; }
#homeTodayFacts .nx-day-event-more { border-top:1px solid var(--line,#cbd3dc); }
#homeTodayFacts .nx-day-event-more > summary { min-height:42px; padding:8px 2px; cursor:pointer; display:flex; align-items:center; justify-content:space-between; gap:8px; list-style:none; font-size:12px; font-weight:700; color:var(--accent,#087b6d); }
#homeTodayFacts .nx-day-event-more > summary::-webkit-details-marker { display:none; }
#homeTodayFacts .nx-day-event-more > summary::after { content:'⌄'; font-size:16px; }
#homeTodayFacts .nx-day-event-more[open] > summary::after { content:'⌃'; }
#homeTodayFacts .nx-day-event-more .nx-day-event { grid-template-columns:54px minmax(0,1fr); padding:9px 0; border-top:1px solid var(--line,#cbd3dc); gap:10px; }
#homeTodayFacts .nx-day-event-more .nx-day-event-art { border-radius:9px; }
#homeTodayFacts .nx-day-event-more .nx-day-event-title { font-size:14px; }
#homeTodayFacts .nx-day-event-note { font-size:10px; line-height:1.5; color:var(--mut,#526272); margin:6px 0 0; }

#homeTodayFacts .nx-today-banner { display:flex; align-items:center; gap:12px; padding:12px; border:1px solid var(--line,#cbd3dc); border-radius:12px; background:var(--field,#f5f7fa); margin:0 0 12px; }
#homeTodayFacts .nx-today-banner[data-special="true"] { background:color-mix(in srgb,var(--chart-warm,#d99b2e) 14%,var(--panel,#fff)); border-color:var(--chart-warm,#d99b2e); }
#homeTodayFacts .nx-today-art { flex:0 0 52px; width:52px;height:52px;padding:6px; border-radius:12px; background:color-mix(in srgb,var(--accent,#087b6d) 12%,var(--panel,#fff)); }
#homeTodayFacts .nx-today-art svg { display:block;width:100%;height:100%; }
#homeTodayFacts .nx-today-banner strong { display:block;font-size:19px;line-height:1.4; }
#homeTodayFacts .nx-today-banner small { display:block;font-size:12px; }
#homeTodayFacts .nx-calendar { margin:0 0 12px; padding:10px 12px; background:var(--field,#f5f7fa); border:1px solid var(--line,#cbd3dc); border-radius:10px; }
#homeTodayFacts .nx-calendar-visual { display:flex; align-items:flex-start; gap:10px; margin:0 0 8px; }
#homeTodayFacts .nx-calendar-photo { margin:0; flex:0 0 clamp(78px,24vw,112px); min-width:0; }
#homeTodayFacts .nx-calendar-photo[hidden] { display:none; }
#homeTodayFacts .nx-calendar-photo img { display:block;width:100%;height:auto;aspect-ratio:1;object-fit:cover;border-radius:8px;background:var(--panel,#fff); }
#homeTodayFacts .nx-calendar-photo figcaption { text-align:center;font-size:10px;line-height:1.4;margin-top:3px; }
#homeTodayFacts .nx-calendar-explanation { flex:1; min-width:0; }
#homeTodayFacts .nx-calendar-name { font-size:17px; line-height:1.5; font-weight:700; }
#homeTodayFacts .nx-calendar-reading { display:block; font-size:12px; }
#homeTodayFacts .nx-calendar-description { margin:5px 0 8px; font-size:13px; line-height:1.6; }
#homeTodayFacts .nx-calendar-labels { display:flex; flex-wrap:wrap; gap:5px; margin:6px 0; }
#homeTodayFacts .nx-calendar-tag { padding:3px 7px; border-radius:6px; border:1px solid var(--line,#cbd3dc); background:var(--panel,#fff); font-size:12px; }
#homeTodayFacts .nx-calendar-details { margin:8px 0 0; }
#homeTodayFacts .nx-calendar-details > summary { cursor:pointer; list-style:none; display:flex; align-items:center; justify-content:space-between; gap:8px; min-height:36px; padding:6px 10px; border:1px solid var(--line,#cbd3dc); border-radius:8px; background:var(--panel,#fff); color:var(--accent,#087b6d); font-size:13px; font-weight:700; }
#homeTodayFacts .nx-calendar-details > summary::-webkit-details-marker { display:none; }
#homeTodayFacts .nx-calendar-details > summary::after { content:'⌄'; font-size:17px; }
#homeTodayFacts .nx-calendar-details[open] > summary::after { content:'⌃'; }
#homeTodayFacts .nx-calendar-detail-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr)); gap:8px; margin:10px 0 0; }
#homeTodayFacts .nx-calendar-detail-card { min-width:0; padding:9px; border:1px solid var(--line,#cbd3dc); border-radius:8px; background:var(--panel,#fff); }
#homeTodayFacts .nx-calendar-detail-header { display:flex; align-items:center; gap:6px; font-size:11px; font-weight:700; color:var(--accent,#087b6d); }
#homeTodayFacts .nx-calendar-detail-icon { font-size:20px; flex:none; line-height:1.2; }
#homeTodayFacts .nx-calendar-detail-value { display:block; font-size:16px; line-height:1.45; margin-top:5px; }
#homeTodayFacts .nx-calendar-detail-entry + .nx-calendar-detail-entry { margin-top:8px; padding-top:8px; border-top:1px solid var(--line,#cbd3dc); }
#homeTodayFacts .nx-calendar-detail-text { margin:4px 0 0; font-size:12px; line-height:1.5; }
#homeTodayFacts .nx-calendar-note { font-size:11px; line-height:1.5; margin:6px 0 0; }
#homeTodayFacts .nx-today-list { display:grid;gap:8px;margin:0;padding:0;list-style:none; }
#homeTodayFacts .nx-today-item { display:grid;grid-template-columns:30px minmax(0,1fr); gap:9px; padding:9px 10px;border:1px solid var(--line,#cbd3dc); border-radius:9px; background:var(--field,#f5f7fa); }
#homeTodayFacts .nx-today-symbol { display:grid;place-items:center;align-self:start; width:30px;height:30px;border-radius:8px; background:var(--active-bg,#e4efed);color:var(--accent,#087b6d);font-size:20px;font-weight:600; }
#homeTodayFacts .nx-today-meta { color:var(--accent,#087b6d);font-size:11px;font-weight:700;margin-bottom:3px; }
#homeTodayFacts .nx-today-text { line-height:1.6;font-size:13px; }
#homeTodayFacts .nx-today-more { margin-top:8px;font-size:12px; }
#homeTodayFacts .nx-today-more summary { margin-bottom:8px; cursor:pointer; }
#homeTodayFacts .nx-today-footer { display:flex;flex-wrap:wrap;align-items:center;gap:6px; }
#homeTodayFacts .nx-today-footer p { flex:1 1 160px;margin:0; }
`;

function renderCalendar(output, date) {
  const wasOpen =
    output.dataset.date === date && output.querySelector('.nx-calendar-details')?.open;
  output.dataset.date = date;
  output.replaceChildren();
  const calendar = calendarFor(date);
  if (!calendar) {
    output.textContent = 'この年の暦データは未登録です。';
    return;
  }
  const element = (tag, className, value) => {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = value;
    return node;
  };
  const season = element(
    'div',
    'nx-today-meta',
    '七十二候 · ' + calendar.solar + ' ' + calendar.part,
  );
  const name = element('div', 'nx-calendar-name', calendar.name);
  const reading = element('span', 'nx-calendar-reading muted', calendar.reading);
  const description = element('p', 'nx-calendar-description', calendar.description);
  const visual = element('div', 'nx-calendar-visual', '');
  const path = seasonArtFor(calendar.name);
  if (path) {
    const figure = element('figure', 'nx-calendar-photo', '');
    const image = document.createElement('img');
    image.alt = calendar.name + 'の季節イメージ';
    image.width = 256;
    image.height = 256;
    image.decoding = 'async';
    image.addEventListener(
      'error',
      () => {
        figure.hidden = true;
      },
      { once: true },
    );
    image.src = new URL('../../' + path, import.meta.url).href;
    figure.append(image, element('figcaption', 'muted', '季節イメージ（AI）'));
    visual.append(figure);
  }
  const explanation = element('div', 'nx-calendar-explanation', '');
  explanation.append(season, name, reading, description);
  visual.append(explanation);
  const labels = element('div', 'nx-calendar-labels', '');
  for (const value of [
    '六曜 ' + calendar.rokuyo,
    '旧暦 ' + calendar.lunar,
    '干支 ' + calendar.zodiac,
    '十二直 ' + calendar.choku,
    '二十八宿 ' + calendar.mansion,
    calendar.monthName + ' · ' + calendar.yearZodiac,
    calendar.moon,
    ...calendar.customs,
    ...calendar.observances,
  ])
    labels.append(element('span', 'nx-calendar-tag', value));
  const details = element('details', 'nx-calendar-details', '');
  details.open = Boolean(wasOpen);
  const summary = element('summary', '', details.open ? '暦の詳細を閉じる' : '暦の詳細を見る');
  details.addEventListener('toggle', () => {
    summary.textContent = details.open ? '暦の詳細を閉じる' : '暦の詳細を見る';
  });
  const grid = element('div', 'nx-calendar-detail-grid', '');
  for (const item of calendarDetailsFor(calendar)) {
    const card = element('div', 'nx-calendar-detail-card', '');
    const header = element('div', 'nx-calendar-detail-header', '');
    const icon = element('span', 'nx-calendar-detail-icon', item.icon);
    icon.setAttribute('aria-hidden', 'true');
    header.append(icon, element('span', '', item.label));
    card.append(header);
    for (const detail of item.entries) {
      const entry = element('div', 'nx-calendar-detail-entry', '');
      entry.append(element('strong', 'nx-calendar-detail-value', detail.value));
      if (detail.reading)
        entry.append(element('span', 'nx-calendar-reading muted', detail.reading));
      entry.append(element('p', 'nx-calendar-detail-text', detail.description));
      card.append(entry);
    }
    grid.append(card);
  }
  details.append(summary, grid);
  const note = element(
    'p',
    'nx-calendar-note muted',
    '季節の目安・暦注の伝承（運勢や実際の気象を示すものではありません） · ',
  );
  note.append(
    sourceLink(KOYOMI_SOURCE, '国立天文台'),
    ' ／ ',
    sourceLink(TRADITION_SOURCE, '国立国会図書館'),
    ' ／ ',
    sourceLink(SEASON_SOURCE, '七十二候'),
  );
  output.append(visual, labels, details, note);
}

function renderAnnualEvents(output, date, entries) {
  const wasOpen = output.dataset.date === date && output.querySelector('details')?.open;
  output.dataset.date = date;
  output.replaceChildren();

  function eventCard(entry) {
    const [title, description, tile] = entry;
    const item = document.createElement('article');
    item.className = 'nx-day-event';
    const art = document.createElement('span');
    art.className = 'nx-day-event-art';
    art.setAttribute('aria-hidden', 'true');
    // Two compressed 4 × 4 theme atlases, shared across dates. No external image requests.
    const index = tile % 16;
    const path = '../../assets/home-koyomi/event-atlas-' + Math.floor(tile / 16) + '.webp';
    art.style.backgroundImage = 'url("' + new URL(path, import.meta.url).href + '")';
    art.style.backgroundPosition =
      ((index % 4) * 100) / 3 + '% ' + (Math.floor(index / 4) * 100) / 3 + '%';
    const body = document.createElement('div');
    body.className = 'nx-day-event-body';
    const category = document.createElement('div');
    category.className = 'nx-day-event-category';
    category.textContent = EVENT_THEMES[tile];
    const name = document.createElement('strong');
    name.className = 'nx-day-event-title';
    name.textContent = title;
    const text = document.createElement('p');
    text.className = 'nx-day-event-description';
    text.textContent = description;
    body.append(category, name, text);
    item.append(art, body);
    return item;
  }

  output.append(eventCard(entries[0]));
  const more = document.createElement('details');
  more.className = 'nx-day-event-more';
  more.open = Boolean(wasOpen);
  const summary = document.createElement('summary');
  function updateSummary() {
    summary.textContent = more.open ? 'ほかの2件を閉じる' : 'ほかの2件を見る';
  }
  updateSummary();
  more.addEventListener('toggle', updateSummary);
  more.append(summary, ...entries.slice(1).map(eventCard));
  const note = document.createElement('p');
  note.className = 'nx-day-event-note';
  const month = date.slice(5, 7);
  note.append(
    sourceLink('https://zatsuneta.com/category/anniversary' + month + '.html', '記念日一覧'),
    ' ／ 月別一覧と照合（制定元は未確認）・テーマイメージ（AI・共用）',
  );
  if (date === '2027-01-02') {
    note.append(
      ' ／ ',
      sourceLink(
        'https://www.city.tatebayashi.gunma.jp/school/sho.dairoku/H29dairoku/toshoshitu/3001tosho.pdf',
        '正月の遊び',
      ),
    );
  }
  output.append(more, note);
}

function start() {
  const station = document.querySelector('#homePane .home-station');
  if (!station || document.getElementById('homeTodayFacts')) return;
  const card = document.createElement('section');
  card.className = 'card';
  card.id = 'homeTodayFacts';
  card.innerHTML =
    '<div class="nx-today-header"><h2>今日は何の日？</h2><time data-heading-date class="nx-today-date"></time></div><div data-events class="nx-day-events" hidden></div><div data-holiday class="nx-today-banner" hidden></div><div data-calendar class="nx-calendar"></div><div data-legacy hidden><div data-facts></div><p data-info class="muted" role="status"></p><div class="nx-today-footer"><p data-source class="muted"></p><button data-retry type="button" class="small">参考情報を再取得</button></div></div>';
  const style = document.createElement('style');
  style.textContent = TODAY_STYLE;
  card.append(style);
  station.prepend(card);
  const find = (name) => card.querySelector('[data-' + name + ']');
  let activeDate = '';
  let inFlight = false;
  let lastAttempt = '';
  function render(date, entry) {
    if (date !== todayDate()) return;
    const { weekday, text } = eventDatePresentation(date);
    const headingDate = find('heading-date');
    headingDate.dateTime = date;
    headingDate.dataset.weekday = String(weekday);
    const day = document.createElement('span');
    day.textContent = dayTitle(date);
    headingDate.replaceChildren(day, text.slice(day.textContent.length));
    const annual = annualEventsFor(date);
    const events = find('events');
    const dateBox = find('holiday');
    const holiday = holidayFor(date);
    events.hidden = !annual;
    dateBox.hidden = Boolean(annual) || !holiday;
    find('legacy').hidden = Boolean(annual);
    renderCalendar(find('calendar'), date);
    if (annual) {
      renderAnnualEvents(events, date, annual);
      return;
    }
    // Keep the pre-existing reference fetch and cache as a fallback for other years.
    events.replaceChildren();
    dateBox.replaceChildren();
    if (holiday) {
      dateBox.dataset.special = 'true';
      const title = document.createElement('strong');
      title.textContent = holiday;
      const dateText = document.createElement('div');
      dateText.append(title, sourceLink(HOLIDAY_SOURCE, '内閣府 · 祝日・休日'));
      dateBox.append(calendarArt(calendarIcon(holiday, date)), dateText);
    }
    const output = find('facts');
    output.replaceChildren();
    const sections = entry?.sections;
    const facts = selectFacts(sections, holiday);
    function factList(items) {
      const list = document.createElement('ul');
      list.className = 'nx-today-list';
      for (const fact of items) {
        const item = document.createElement('li');
        item.className = 'nx-today-item';
        const symbol = document.createElement('span');
        symbol.className = 'nx-today-symbol';
        symbol.setAttribute('aria-hidden', 'true');
        symbol.textContent = TOPIC_SYMBOL[fact.icon];
        const body = document.createElement('div');
        const meta = document.createElement('div');
        meta.className = 'nx-today-meta';
        const year = /^((?:紀元前)?[0-9０-９]{1,5}年)\s*[-–—－]\s*/.exec(fact.text);
        meta.textContent = fact.label + (year ? ' · ' + year[1] : '');
        const text = document.createElement('div');
        text.className = 'nx-today-text';
        text.textContent = year ? fact.text.slice(year[0].length) : fact.text;
        body.append(meta, text);
        item.append(symbol, body);
        list.append(item);
      }
      return list;
    }
    if (facts.length) {
      output.append(factList(facts.slice(0, 1)));
      if (facts.length > 1) {
        const more = document.createElement('details');
        more.className = 'nx-today-more';
        const summary = document.createElement('summary');
        summary.textContent = 'ほかの話題を見る（' + Math.min(facts.length - 1, 2) + '件）';
        more.append(summary, factList(facts.slice(1, 3)));
        output.append(more);
      }
    }
    const revision = Number(entry?.revision);
    const url =
      Number.isSafeInteger(revision) && revision > 0
        ? 'https://ja.wikipedia.org/w/index.php?oldid=' + revision
        : 'https://ja.wikipedia.org/wiki/' + encodeURIComponent(dayTitle(date));
    const foot = find('source');
    foot.replaceChildren(
      sourceLink(url, 'Wikipedia 当日ページ'),
      ' ／ 参考情報（原典未照合・整形抜粋）・',
      sourceLink(LICENSE, 'CC BY-SA 4.0'),
    );
    find('info').textContent = !sections
      ? '日付別の参考情報を取得できていません。'
      : !entry.selectionVersion
        ? '以前の取得内容から選別しました。全候補を選別するには再取得してください。'
        : facts.length
          ? ''
          : '今日の選別条件に合う参考情報はありません。';
  }
  function read(date) {
    try {
      const entry = JSON.parse(localStorage.getItem(CACHE_KEY));
      return entry?.date === date &&
        entry.sections &&
        ['history', 'science', 'birthdays', 'anniversaries'].every(
          (key) =>
            Array.isArray(entry.sections[key]) &&
            entry.sections[key].every((item) => typeof item === 'string' && item.length <= 180),
        )
        ? entry
        : null;
    } catch (_) {
      return null;
    }
  }
  async function refresh(force = false) {
    const date = todayDate();
    if (activeDate !== date) {
      activeDate = date;
      render(date, annualEventsFor(date) ? null : read(date));
    }
    if (annualEventsFor(date)) return;
    let attempted = false;
    try {
      attempted = localStorage.getItem(ATTEMPT_KEY) === date;
    } catch (_) {
      /* in-memory guard */
    }
    if (!force && (read(date) || lastAttempt === date || attempted)) return;
    if (!navigator.onLine || inFlight) return;
    lastAttempt = date;
    try {
      localStorage.setItem(ATTEMPT_KEY, date);
    } catch (_) {
      /* in-memory guard */
    }
    inFlight = true;
    find('retry').disabled = true;
    find('info').textContent = '参考情報を取得中…';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(dateRequest(date), {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      });
      if (!response.ok) throw Error('fetch failed');
      const data = await response.json();
      if (typeof data.parse?.wikitext !== 'string' || data.parse.wikitext.length > 1500000)
        throw Error('invalid response');
      const entry = {
        date,
        revision: data.parse.revid,
        selectionVersion: 1,
        sections: parseDatePage(data.parse.wikitext),
      };
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(entry));
      } catch (_) {
        /* display even when cache unavailable */
      }
      render(date, entry);
    } catch (_) {
      if (date === todayDate())
        find('info').textContent = '参考情報を取得できません。後から再取得してください。';
    } finally {
      clearTimeout(timer);
      inFlight = false;
      find('retry').disabled = false;
    }
  }
  find('retry').addEventListener('click', () => void refresh(true));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void refresh();
  });
  window.addEventListener('online', () => void refresh());
  window.setInterval(() => {
    if (activeDate !== todayDate()) void refresh();
  }, 60000);
  void refresh();
}
if (typeof document !== 'undefined') start();
