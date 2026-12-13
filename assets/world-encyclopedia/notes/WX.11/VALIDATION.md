# WX.11 水蒸気圧 — Ver.3.1 編集・検証記録

## 基準と判定
- 正式ID WX.11／水蒸気圧／hPa。標準項目。snapshot基準commit `3febbd3f1ddc66e522839da1e73ac5796b43b8de`（5.2.7、契約上の基盤5.2.8）。
- 2026-12-08 GitHub mainの公開catalogとledgerの対象行をWebで照合し、名称、単位、FCST、露点由来経路が一致。個別item/statusの最新版は取得不能（初版でrawとblobアクセス失敗、今回も両個別raw URLの再照会が失敗）。不存在とは扱わない。現行最大revisionは未確定。snapshot manifestのWX.11は未作成なので暫定revision 1。今回の再制作は未適用の前回候補を置き換えるため同じ暫定revisionを維持し、適用前に最新最大+1を確認する。
- 構造検査 PASS、編集機械検査 PASS。編集自己審査は下記。実サイト統合・表示は未実施。状態は作成中。条件付き候補。最新個別本文を無条件に上書きしない。
- 実際の取得アダプタの係数、集計、地点、リードタイム未確認。記事は取得コードを変更しない。

## 編集メモ
- 中心命題：水蒸気圧は実際の水蒸気分圧であり、飽和圧との比較で相変化を理解できる。
- 誤解：湿度の低下は水蒸気の減少である。導入は冷たい缶と暖かい表面。同じ空気でも結露する場所が異なる。
- 因果連鎖：分子衝突→分圧→相平衡→露点・RH→実測の変動→結露・潜熱・設備判断。
- 読後：露点から換算、実測と予報を区別して変動を読む、設備リスクを一次推定し不足情報を説明。
- 役割分担：WX.04 気温の時系列／WX.08 飽和への近さ／WX.09 体積密度／WX.10 露点／WX.11 分圧／WX.12 現地全圧／WX.13 更正気圧／WX.36,37 不足量／WX.38 蒸発散。
- 広さ：気象・空調・物質移動に跨るが、近接湿度項目と分担する標準記事。標準目標12,000〜15,000字。改稿後13,702字。

## 機械集計
|タブ|本文字数（非空白text/key）|
|---|---:|
|basic|3,030|
|theory|3,998|
|evaluation|3,352|
|practice|3,322|
|合計|13,702|
20章、25問（基礎・原理・計算読解・実務・考察各5）、数式12、図17、出典18、問い10、例5、事例5。下限8,000、標準目標12,000とも達成。配分は目安。意味タグ：{'【最重要】': 3, '【原理】': 5, '【実務】': 4, '【注意】': 4, '【発見】': 6}
問い回答位置：01 B01、02 B02、03 B03、04 T01、05 T02/T05、06 T03、07 E02、08 E04、09 P03、10 P04。

## 図版台帳
|ID|位置|型|問い・根拠・仮定|
|---|---|---|---|
|can|B01|現象断面|仮想空気30℃・RH50%。冷面15℃でeが表面飽和圧を超える。青丸は水滴の模式表示。 根拠：自作SVG／MAG・DEW|
|partial|B02|構成比較|横棒の青部分は2%。下段は拡大した説明欄。理想混合気体の仮想例である。 根拠：自作SVG／PSU|
|equilibrium|B03|現象断面|閉じた容器、一定温度の飽和状態。矢印は分子の往復を表し、同じ平均速度を概念的に示す。 根拠：自作SVG／PSU・MAG|
|rhcontrast|B04|比較棒図|仮想条件。RHの大小とeの大小が逆転する。 根拠：自作SVG／MAG|
|map|B05|体系図|概念上の変換関係。Portalの各系列が一致することを示す図ではない。 根拠：自作SVG／CAT・LED・PSU|
|saturation|T02|計算グラフ|Magnus式から計算。0〜40℃の液水面に対する値。 根拠：自作SVG／MAG|
|cooling|T01|計算グラフ|仮想空気e=20hPaを定圧で冷却。露点約17.5℃以下は平衡凝結を仮定。 根拠：自作SVG／MAG・PSU|
|capacitor|T03|装置断面|特定製品の実機図ではない。感湿誘電体の容量変化を校正して湿度を推定する。 根拠：自作SVG／NHA・JMA|
|shield|T03|装置断面|二重筒と通風の概念断面。位置、風路、ファン形状は実機の再現ではない。 根拠：自作SVG／JMA|
|sensitivity|T04|感度グラフ|仮想露点20℃の近傍。0.5Kで約0.72hPaの一次誤差。 根拠：自作SVG／MAG|
|averaging|T05|比較棒図|仮想二時点10℃・30℃。左は平均露点20℃の換算、右は個別換算後の平均。 根拠：自作SVG／MAG|
|altitude|E02|比較棒図|e=20hPa一定の仮想条件。現地気圧に依存する。 根拠：自作SVG／MIX・PSU|
|osaka-e|E03|実測グラフ|気象庁 大阪 2025-08-01、24正時の公開値。縦軸は24から。線は点を結んだもので連続測定ではない。 根拠：自作SVG／OBS|
|osaka-rh|E03|実測グラフ|大阪の同じ時刻の公表値。午前のRH低下をeの推移と見比べる。縦軸40〜80%。 根拠：自作SVG／OBS|
|coil|P01|設備断面|コイル面が露点未満になる条件で凝結。ドレンは液水。空気経路・コイル形状は概念図。 根拠：自作SVG／PSU・本文の質量収支|
|panel|P03|設備断面|冷点、測定点、ヒーターを概念的に表示。機器の施工図・改造指示ではない。 根拠：自作SVG／本文P03・DEW|
|residual|E03|実測値からの計算差グラフ|公表露点からのMagnus換算値−公表e、24点。縦軸hPa、符号付き棒、ゼロ線。最大絶対差0.120hPa。独立校正ではない。 根拠：自作SVG／OBS・MAG|
全図は独自SVG（外部写真・転載なし）。現象断面、装置断面、体系図、比較図、計算グラフ、実測グラフの6種。CairoSVGで360/390px相当のラスター生成を全16点に実施。初回日本語欠字を検出してNoto Sans CJK JPを指定、再描画で改善。一部添字をASCII表記へ変更、重なりを調整。追加図residualは360/390pxのPNGを個別目視し、文字・ゼロ線・符号・凡例代替の注記・時刻を確認した。既存16図は初版の単独描画確認を継承。実端末のフォント・ダークモード・アプリ表示は未実施。写真は気象庁の地上観測ページおよび那覇航空測候所の公式写真リンクを採用し、再配布条件の個別確認をしていないため転載しない。

## 出典の主張対応（閲覧日2026-12-08）
|ID|資料|支持する主張・確認箇所|
|---|---|---|
|JMA|[地上気象観測](https://www.jma.go.jp/jma/kishou/know/chijyou/surf.html)|地上気象観測装置・通風筒・観測種目|
|NHA|[温度計・湿度計](https://www.data.jma.go.jp/naha-airport/kansoku/atdt/atdt.html)|露点と静電容量式湿度計、公式写真リンク|
|TERM|[気温、湿度](https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html)|水蒸気・露点温度の用語|
|OBS|[大阪 2025年8月1日 1時間ごとの値](https://www.data.jma.go.jp/stats/etrn/view/hourly_s1.php?block_no=47772&day=01&month=8&prec_no=62&view=&year=2025)|1〜24時の蒸気圧、気温、露点、湿度、風向|
|OM|[Weather Forecast API](https://open-meteo.com/en/docs)|2m dewpoint・relative humidity・モデル由来の時系列|
|NWS|[Vapor Pressure Calculator](https://www.weather.gov/epz/wxcalc_vaporpressure)|実際の水蒸気圧は露点、飽和圧は気温から算出|
|MIX|[Mixing Ratio Calculator](https://www.weather.gov/epz/wxcalc_mixingratio)|露点・気圧と混合比|
|PSU|[METEO 300 Lesson 3: Moist Processes](https://courses.ems.psu.edu/meteo300/book/export/html/517)|分圧・比湿・混合比・クラウジウス＝クラペイロン・湿潤過程|
|ICE|[3.3 Phase Diagram for Water Vapor](https://courses.ems.psu.edu/meteo300/node/584)|水面と氷面の飽和圧|
|MAG|[Saturation vapor pressure](https://web.ics.purdue.edu/~dchavas/teaching/interactive/saturation-vapor-pressure.html)|Magnus係数6.112、17.67、243.5、局所温度感度|
|DEW|[Dew Point vs Humidity](https://www.weather.gov/arx/why_dewpoint_vs_humidity)|定圧の露点と相対湿度|
|WIKIJA|[蒸気圧](https://ja.wikipedia.org/wiki/%E8%92%B8%E6%B0%97%E5%9C%A7)|気象学における蒸気圧・一般概念|
|WIKIEN|[Vapor pressure](https://en.wikipedia.org/wiki/Vapor_pressure)|平衡蒸気圧の一般概念|
|CAT|[world500_catalog.json（main閲覧）](https://raw.githubusercontent.com/SatoshiSuzuki3104/study-portal/main/world500_catalog.json)|WX.11正式名称・単位・候補出典|
|LED|[world502_ledger.json（main閲覧）](https://raw.githubusercontent.com/SatoshiSuzuki3104/study-portal/main/world502_ledger.json)|WX.11 FCST、露点由来、未確定集計・地点|
|WET|[NWS 乾湿球換算式](https://www.weather.gov/media/epz/wxcalc/rhTdFromWetBulb.pdf)|p.1の式を原文画像でも照合。現地気圧、経験係数、露点逆算。資料版の日付は不明。|
|PRESS|[Vaisala 圧縮空気測定技術資料](https://www.vaisala.com/en/expert-article/beyond-dew-point-value-how-ensure-high-quality-dry-compressed-air-in-your-process)|How to measure / Where to measureの各節。圧力露点、測定位置、採取管の凝結・漏れ。メーカー資料であって法定基準ではない。|
|HUM|[Vaisala 湿度指標の技術解説](https://www.vaisala.com/en/application-note/many-faces-of-water-vapor-relative-humidity-dewpoint-mixing-ratio)|分圧・加熱時のRH・湿球原理。過飽和の扱いは本文の熱力学説明を優先。|
現行の法令・個別製品規格、資格の過去問番号、歴史上の発明年は原典照合していないため断定しない。実務は教育的判断例であり仕様・安全手順を代替しない。

## 実測・再現性
JMA OBS：大阪47772、2025年8月1日1〜24時、公開表の蒸気圧hPa・RH%を転記。24値、欠測0（蒸気圧欄）、合計685.0、平均28.5416667hPa、最小25.2（20/21時）、最大31.0（13時）。6→12時 Δe=+0.8hPa、ΔRH=−19ポイント。18→19時 Δe=−4.1hPa。数値は本文とSVGに収録、公式表から再現可能。日平均の公式集計とは区別し、気団原因は未確定。Portalの予報値と混ぜない。

再照合：同日公開表の露点とeの24点を再転記し、本文E03に全値を収録。差の定義はMagnus式のe(露点)−公表e。平均−0.0127548hPa、MAE 0.0431273hPa、RMSE 0.0531692hPa、最大絶対差0.1195068hPa（24時）。再現方法：各時刻を対応させ、差の和/24、絶対差の和/24、差の二乗平均の平方根、最大絶対値を算出。丸めと式の差は候補であり確定原因ではない。予報精度や独立校正の証明ではない。

## 数値・問題の再計算
Magnus式 e_s=6.112 exp(17.67t/(243.5+t)) をPythonで再計算。
- 0℃: 6.1120hPa, 10℃: 12.2717hPa, 15℃: 17.0405hPa, 20℃: 23.3695hPa, 25℃: 31.6743hPa, 28℃: 37.8100hPa, 30℃: 42.4558hPa, 40℃: 73.9490hPa
- RH(30℃,e=20)=47.108%; ρ(30℃,20hPa)=14.296g/m³。
- r(1000,20)=12.694、r(800,20)=15.949g/kg。二時点平均=27.3637hPa。
- 露点20℃の相対感度=0.06197/K。空調事例の除湿量=35.154kg/h。
- Q01–10定義・原理照合、Q11–15上記計算とOBS、Q16–20ケースの条件・安全性、Q21–25適用限界・別条件を自己点検。Q17 1×0.01×3600=36kg/h。事例05の圧縮後分圧10×7=70hPa（凝結前・理想組成一定）。

追加再計算：乾湿球30/24℃、現地1000hPa：e=25.763247hPa、RH=60.68258%、露点21.58312℃。10℃飽和空気を定圧25℃に加熱：e=12.271696hPa、RH=38.74339%。圧縮例e=10/70hPaの液水露点は6.97898/38.97854℃。盤の26℃・70%：e=23.53036hPa、露点20.11076℃、表面19℃との差−1.11076K。独立な標準不確かさ0.3K、0.5Kの二乗和平方根0.58310K、0.2±2u=−0.96619〜1.36619K。

## 編集自己審査（独立審査ではない）
|軸|前回→再評価|根拠・改善・残存欠点|
|---|---:|---|
|科学|18→19/20|乾湿球の経験式をNWS原文画像で照合、定圧と定容の違い、結露余裕の合成不確かさを数値化。追加値を再計算。高圧非理想・氷面の厳密補正は未収録。|
|文章|18→18/20|冬の暖房、測定圧力の逆転など読者が予測できる例を追加。独立読者評価なしのため点数据置。|
|専門|13→14/15|乾湿計の補正係数、現地気圧、液水基準、圧力露点の測定条件を技術原典で補強。個別測器の仕様・校正規格は未確認。|
|視覚|12→13/15|独立した符号付き差グラフを追加し、360/390pxで文字・符号・軸を目視。17点。実機写真は公式リンク代替、アプリ表示は未試験。|
|実務|9→9/10|盤の最冷部の数値例、圧縮空気の測定場所と圧力条件を追加。施設固有の判断は未検証のため据置。|
|データ|9→10/10|教材上の公開実測分析について、24点の露点とeを再照合し、差の再現手順と統計量、独立校正ではないという制約を明示。Portal保存値の検証は別の統合試験に残る。|
|問題|5→5/5|既存25問を変更せず、再検査で問題構成を確認。|
|出典|4→4/5|3資料追加、原典の支持箇所を特定。版固定・画像の配布権利未確認につき据置。|
|合計|88→92/100|90点以上、科学16以上、文章16以上、視覚12以上の自己審査条件を満たす。採点は制作者による自己評価で、独立審査・本番統合合格ではない。|

## 実画面・統合
Wikipedia位置、4タブ、意味色5種、数式の実レンダリング、スマホ実端末、暗色、現在値、学習状態、キャッシュ、他機能：全て未実施。SVGの単独ラスター生成はアプリ試験とは別。構造・編集機械PASS、編集自己審査92点で条件達成、表示未実施、統合承認なし。作成中として保存。

## 検査コマンド
`python validate.py --snapshot --pack /mnt/data/wx11_revised` → PASS
`python editorial_validate.py --snapshot --pack /mnt/data/wx11_revised` → structural PASS / editorial_mechanical PASS。
差分ZIPは対象IDのJSONペア、SVG17点、notesのみ。展開後再検査・CRC確認を実施した。構造検査の文字数13,715は旧集計定義、編集機械検査の非空白text/key文字数13,702を採用する。

## 追加検証（2026-12-08 JST）
- GitHub公開CHANGELOG（https://github.com/SatoshiSuzuki3104/study-portal/blob/main/CHANGELOG.md ）の先頭にVer.5.2.8基盤と個別本文/statusの取得・revision比較仕様が記載されていることを確認。これは公開変更履歴の確認であり、本番稼働の確認ではない。
- GitHub API、rawおよびblobのWX.11個別item/status、assetsディレクトリ、本番Pages URLは取得不能。git ls-remoteもDNS解決不能。不存在とは判定しない。暫定revision 1を維持。
- 独立した試験用HTMLを実際のWX.11 JSONから生成し、ローカルChromiumとMathJaxで試験。360/390/1280px × ライト/ダークの6条件で全てPASS。全20章、画像17点の読み込み、独立数式12点のSVG描画（mjx-merrorなし）、確認問題25点、4タブのEnterキー操作、解答開閉、ページ横溢れなし、JS実行時例外なし。5タグを許可リストの色で表示する独立試験用CSSを使用。390px暗色の画面を目視。
- 独立HTMLは本番JS/CSS/SW/認証/保存を利用しない。色の本番実装、現行最大revision、統合承認、実端末・実通信は依然未確認。statusは作成中のまま。本文・statusの内容は変更せず、検証文書のみ追記したため暫定revisionも変更しない。

---

# WX.11 水蒸気圧 r2 検証

基準main 4d43303e47180b4e1800b6ca6fb216a80740d5a9。単位 hPa、revision 1→2、status 作成中。

| 段階 | 字数（数式・問題含む場合あり） | 図 | 問題 | 数式 |
|---|---:|---:|---:|---:|
| L1 | 165 | 1 | — | — |
| L2 | 927 | 3 | — | — |
| L3 | 4815 | 6 | 5 | 9 |
| L4 | 17216 | 17 | 25 | 12 |

4タブ20章を保持。章・ブロック・図ID・出典参照、本文/statusの整合、段階字数、原本とreferencesの完全一致を検査。基準mainで全図版パスの実在確認済み。既存出典の気象庁原典ページを2026-12-08に再取得し一部数値を照合。全数値・出典・図の権利の独立再監査は未完。現行台帳の系列とアダプタを確認し、実測とモデル・派生値を区別。現在保存値の真正性は保証しない。既存図版を利用、新規素材なし。

品質90点以上・完成認定は保留（原典・図版・実画面の独立監査未完）。ローカルvalidate.py・Node・Playwright未実行（GitHub直接clone不可）。CIはPRで別途確認。PC/iPad/スマホ実機・テーマ・Pages未確認。

変更：items/WX.11.json、status/WX.11.json、notes/WX.11/CHANGELOG.md、notes/WX.11/VALIDATION.mdのみ。

出典：
- 地上気象観測: https://www.jma.go.jp/jma/kishou/know/chijyou/surf.html
- 温度計・湿度計: https://www.data.jma.go.jp/naha-airport/kansoku/atdt/atdt.html
- 気温、湿度: https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html
- 大阪 2025年8月1日 1時間ごとの値: https://www.data.jma.go.jp/stats/etrn/view/hourly_s1.php?block_no=47772&day=01&month=8&prec_no=62&view=&year=2025
- Weather Forecast API: https://open-meteo.com/en/docs
- Vapor Pressure Calculator: https://www.weather.gov/epz/wxcalc_vaporpressure
- Mixing Ratio Calculator: https://www.weather.gov/epz/wxcalc_mixingratio
- METEO 300 Lesson 3: Moist Processes: https://courses.ems.psu.edu/meteo300/book/export/html/517
- 3.3 Phase Diagram for Water Vapor: https://courses.ems.psu.edu/meteo300/node/584
- Saturation vapor pressure: https://web.ics.purdue.edu/~dchavas/teaching/interactive/saturation-vapor-pressure.html
- Dew Point vs Humidity: https://www.weather.gov/arx/why_dewpoint_vs_humidity
- 蒸気圧: https://ja.wikipedia.org/wiki/%E8%92%B8%E6%B0%97%E5%9C%A7
- Vapor pressure: https://en.wikipedia.org/wiki/Vapor_pressure
- world500_catalog.json（main閲覧）: https://raw.githubusercontent.com/SatoshiSuzuki3104/study-portal/main/world500_catalog.json
- world502_ledger.json（main閲覧）: https://raw.githubusercontent.com/SatoshiSuzuki3104/study-portal/main/world502_ledger.json
- Relative Humidity and Dewpoint Temperature from Temperature and Wet Bulb Temperature: https://www.weather.gov/media/epz/wxcalc/rhTdFromWetBulb.pdf
- Beyond the dew-point value: How to ensure high-quality dry compressed air in your process: https://www.vaisala.com/en/expert-article/beyond-dew-point-value-how-ensure-high-quality-dry-compressed-air-in-your-process
- The many faces of water vapor: Relative humidity, dewpoint, mixing ratio…: https://www.vaisala.com/en/application-note/many-faces-of-water-vapor-relative-humidity-dewpoint-mixing-ratio
