# WX.14 気圧前日差（hPa） revision 2
2026-12-08。原契約snapshotに加えGitHub HEAD da2e62b5936f8abbb8b7da6970e5fdbfbe8e81f0を取得・再照合。WX.14はマスタに存在し、旧分類別本文・個別本文・statusに公開済み本文はない。先行納品revision 1に対する改訂。標準区分、目標12,000字。編集本文9,673字から12,143字に改訂。
## 編集メモ
中心命題は二本の日平均線の高低と瞬時の傾きの区別。今朝は下降中でも日平均差は正になり得る。気柱の質量→気圧→海面換算→二日分の平均→符号→計器と施設ログの判断。読後には差を再計算し、時刻・日界の取り違えを説明し、水位の大気圧補正に必要な別の入力を選べる。
近接項目：WX.12 現地気圧＝測器高度、WX.13 海面更正気圧＝換算水準、WX.14＝モデル日平均の差。前二者の観測候補とは別系列。
## 本文と計算
問い01～10の回答は順に B01、B02、B03、B04、B05、T01、T04、E02、E04、P03。T05に5例、P02に5事例。P05の25問は基礎・原理・計算読解・実務・考察各5。演習11～15再計算：−1.1 hPa、＋2.5 hPa、−2 hPa、1010.8 hPa、約0.28 hPa。大阪の1～5日を原表の海面平均列から抽出し隣接差を十進計算で検算。9月1日は前月末未抽出。全値をPortalの現行値とは区別。データ以外の曲線は理論・仮定例。
## 検証
{
  "id": "WX.14",
  "tier": "standard",
  "result": "PASS",
  "characters": {
    "basic": 2354,
    "theory": 3731,
    "evaluation": 3222,
    "practice": 2836
  },
  "total": 12143,
  "minimum_total": 8000,
  "standard_target": 12000,
  "target_is_advisory": true,
  "tag_counts": {
    "【最重要】": 3,
    "【原理】": 4,
    "【実務】": 5,
    "【注意】": 4,
    "【発見】": 4
  },
  "quizzes": 25,
  "figures": 15,
  "issues": []
}
## 図版台帳
- B01 / slope　下降中でも昨日より高い。模式的な二日の代表点を左から読む。今日の二点はどちらも昨日より高く、二点間の傾きは負。　独自作図・仮定値。
- B03 / midnight　谷を日界で分ける。通常時より8 hPa低い期間が各日に3時間ずつ入る仮定。棒は各日平均への寄与で、左右の差はゼロ。　独自作図・仮定値。
- B04 / height　海面にそろえる高さの意味。斜線は地形。観測点から基準面までの気柱を仮定して圧力を換算する。高さ・距離は縮尺不同。　自作概念断面・気象庁 船舶気象観測指針。
- B05 / series　三つのカードの照合表。行ごとに高さと出所を追う。WX.13の表示値をWX.14の実入力とみなせない。　自作比較表・同梱台帳。
- T01 / column　空気層の力のつり合い。上下の圧力を面積倍して力とする。下面からの力が上面からの力と層の重さを支える。矢印は方向を表す。　独自作図・説明用の仮定。
- T02 / wave　半日周期の成分と平均。一定の背景値からの偏差を3時間ごとに例示。正負の面積が等しく、完全な24時間窓で平均はゼロ。　独自作図・仮定値。
- T03 / diaphragm　容量式気圧計の受圧部。上の膜のたわみと下の固定電極の間隔に注目する。変形を強調した原理図で寸法は模式的。実物は気象庁の気圧計資料を参照。　自作断面・気象庁 船舶気象観測指針。
- T04 / corr　誤差の相関と差の不確かさ。横軸は二日分の誤差相関係数。各日の標準不確かさを0.3 hPaとした理論値。右端では共通誤差が相殺。　独自作図・仮定値。
- T05 / step　急落が日平均に現れる日。初日の最後の3時間だけ1008 hPa、翌日は終日1008 hPaと仮定。点は各日平均で、線は点の順序を示す。　独自作図・仮定値。
- E03 / osaka　大阪の海面気圧・日平均。大阪、2024年9月。縦軸は海面気圧。日平均を順につなぎ、隣接点の上下を次の差の図と照合する。　気象庁 大阪の日別観測値を基に自作。
- E03 / osakad　大阪の海面気圧・前日差。大阪、2024年9月。ゼロから上へ伸びる棒は上昇、下は低下。1日は比較範囲外。元の日平均の丸め済み公表値から算出。　気象庁 大阪の日別観測値から独自計算。
- E04 / spike　一日の入力誤差が二日に映る。真の値は一定、当日だけ5 hPa過小という仮定。縦軸は日差への寄与で、翌日に正の反動が出る。　独自作図・仮定値。
- E05 / holes　欠けた日を飛び越さない。上段を暦日順に読み、差に必要な二つの値を選ぶ。気圧はhPa、仮定例。　独自作図・説明用の仮定。
- P01 / tank　開放水槽の受圧点。水面にかかる外気圧とセンサー上の水柱の寄与を順にたどる。密閉タンクにはそのまま適用できない。　独自作図・説明用の仮定。
- P04 / forecast　共通の偏りは差から消える。同じ二日とも予報が3 hPa高い仮定。日差の予報誤差は二本目から一本目を引くためゼロ。　独自作図・仮定値。

図は時系列、棒グラフ、鉛直断面、計器断面、比較表。気象庁の測器解説を参照し、転載写真の代わりに容量変化を示す独自断面を作成。SVGは幅420のviewBox。全図のSVG文字境界をブラウザで計測し、viewBoxからのはみ出しなし。実端末固有の視認性は別検証。
## 原典と根拠（2026-12-08参照）
- OM　Weather Forecast API　Hourly Parameter Definition: pressure_msl / surface_pressure、models、timezone　https://open-meteo.com/en/docs
- OS　大阪 2024年9月 日ごとの値　大阪の海面平均・最低と降水量（本文対象日）　https://ds.data.jma.go.jp/obd/stats/etrn/view/daily_s1.php?block_no=47772&day=&month=9&prec_no=62&view=a2s&year=2024
- JMA　地上気象観測　地上気象観測の概要　https://www.jma.go.jp/jma/kishou/know/chijyou/surf.html
- SENSOR　航空気象観測の気圧計　電気式気圧計と航空での利用　https://www.jma.go.jp/jma/kishou/know/kouku/2_kannsoku/22_amos/index2.html
- SHIP　船舶気象観測指針（改訂第8版）　気圧の観測、電気式気圧計、海面更正　https://www.data.jma.go.jp/marine/brochure/guide-jp.pdf
- NWS　Glossary: Pressure Tendency　指定期間内の変化の量と経過　https://marine.weather.gov/glossary.php?word=pressure+tendency
- JA　気圧　気圧の上位概念　https://ja.wikipedia.org/wiki/%E6%B0%97%E5%9C%A7
- EN　Atmospheric pressure　高度と大気圧　https://en.wikipedia.org/wiki/Atmospheric_pressure
- USGS　Use of Submersible Pressure Transducers in Water-Resources Investigations　基準圧の区別、圧力式水位観測　https://pubs.usgs.gov/twri/twri8a3/index.html

- PORTAL　extra506.py のparse_weather、weather、collect.pyの代表座標。現行コードへの固定リンクは本文の出典参照。
## 改訂版の判定
構造検査・編集機械検査は納品ZIPを展開し、添付仕様のvalidate.py、editorial_validate.pyをそれぞれ --repo portal --pack 展開先 と --snapshot --pack 展開先 で実行、4試験PASS。予報アダプタでは既存test_surfaceの2日間＋2 hPa、独立した4日間で中央の一日が欠測した後に＋3 hPaで再開する境界試験がPASS。実通信・保存済み観測の証明には使わない。
自己校閲：科学19/20（離散平均と積分の関係、天候の反例）、文章18/20（当直者の問いから計器へ接続）、専門14/15（時間ずれ・欠測・共分散）、視覚13/15（15図すべて読込、実端末個体差あり）、実務9/10（地方公共施設の仮想例）、データ9/10（大阪の原表から二列の照合、予報実績は対象外）、問題5/5（全25問、計算5問再計算）、出典5/5（現行取得コード追加）。計92/100。独立した人間の校閲は未実施。
## 表示試験
現行GitHubコードの隔離コピーに個別資産を配置し、実アプリのWX.14ボタンと百科事典ローダーを使用。現行基盤単体ではタグを文字表示し、意味色は単色。既存のNEXUS_Encyclopedia_5Color_Update.zipのworld-encyclopedia.jsを加えた構成で、360px明色、390px暗色、1280px明色をChromiumで検証。全幅でWikipedia導入、4タブ×5章、15図のデコード、5式のMathJax SVG組版、25問の描画と解答展開、キーボードのHome、閉じる操作、横溢れなしを確認。5種の実効文字色を取得して明暗別の契約色に一致。取得なし表示、隔離した学習状態の変更と再表示、本文Cache Storage登録、再取得失敗時の本文再表示を確認。Service Workerを介する完全オフライン再起動、実機Safari、クラウド同期、本番の保存値・公開デプロイは対象外。
判定：本文作成済み／構造PASS／編集機械PASS／適用前表示試験PASS（5色基盤併用）。既存の5色更新を含まない現行コードに対して五色表示を保証しない。公開承認・本番反映なし。

---

# WX.14 気圧前日差 r3 検証

基準main 4d43303e47180b4e1800b6ca6fb216a80740d5a9。単位 hPa、revision 2→3、status 作成済み。

| 段階 | 字数（数式・問題含む場合あり） | 図 | 問題 | 数式 |
|---|---:|---:|---:|---:|
| L1 | 156 | 1 | — | — |
| L2 | 876 | 3 | — | — |
| L3 | 4291 | 5 | 5 | 3 |
| L4 | 15619 | 15 | 25 | 5 |

4タブ20章を保持。章・ブロック・図ID・出典参照、本文/statusの整合、段階字数、原本とreferencesの完全一致を検査。基準mainで全図版パスの実在確認済み。既存出典の気象庁原典ページを2026-12-08に再取得し一部数値を照合。全数値・出典・図の権利の独立再監査は未完。現行台帳の系列とアダプタを確認し、実測とモデル・派生値を区別。現在保存値の真正性は保証しない。既存図版を利用、新規素材なし。

品質90点以上・完成認定は保留（原典・図版・実画面の独立監査未完）。ローカルvalidate.py・Node・Playwright未実行（GitHub直接clone不可）。CIはPRで別途確認。PC/iPad/スマホ実機・テーマ・Pages未確認。

変更：items/WX.14.json、status/WX.14.json、notes/WX.14/CHANGELOG.md、notes/WX.14/VALIDATION.mdのみ。

出典：
- Weather Forecast API: https://open-meteo.com/en/docs
- 大阪 2024年9月 日ごとの値: https://ds.data.jma.go.jp/obd/stats/etrn/view/daily_s1.php?block_no=47772&day=&month=9&prec_no=62&view=a2s&year=2024
- 地上気象観測: https://www.jma.go.jp/jma/kishou/know/chijyou/surf.html
- 航空気象観測の気圧計: https://www.jma.go.jp/jma/kishou/know/kouku/2_kannsoku/22_amos/index2.html
- 船舶気象観測指針（改訂第8版）: https://www.data.jma.go.jp/marine/brochure/guide-jp.pdf
- Glossary: Pressure Tendency: https://marine.weather.gov/glossary.php?word=pressure+tendency
- 気圧: https://ja.wikipedia.org/wiki/%E6%B0%97%E5%9C%A7
- Atmospheric pressure: https://en.wikipedia.org/wiki/Atmospheric_pressure
- Use of Submersible Pressure Transducers in Water-Resources Investigations: https://pubs.usgs.gov/twri/twri8a3/index.html
- Study Portal 地上気象モデル取得処理: https://github.com/SatoshiSuzuki3104/study-portal/blob/da2e62b5936f8abbb8b7da6970e5fdbfbe8e81f0/world_backend/extra506.py
