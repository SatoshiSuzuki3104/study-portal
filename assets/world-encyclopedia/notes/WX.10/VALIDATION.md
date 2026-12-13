# WX.10 露点温度 — 編集・検証記録 v3.1

## 基準・照合
- ID WX.10、名称 露点温度、単位 ℃。標準項目。
- 基準commit 3febbd3f1ddc66e522839da1e73ac5796b43b8de、基準版5.2.7、想定基盤5.2.8、データ契約1。snapshotのmanifestでは未作成。
- 公開GitHubのmanifest・台帳の対象箇所も閲覧確認：WX.10未作成（旧manifest）、om_hourly/om_hourly_archive、dew_point_2m、平均。最新個別本文・statusの取得は不成功、git ls-remoteはDNS失敗。不存在とは扱わない。revision 2は暫定（初稿1の改訂。現行最大未確認）。現行ローダー・最大revisionの照合未完。
- 基準台帳の実通信・保存・表示・運用フラグは未確認。JMA候補とモデル実経路を区別。

## 編集メモ
中心命題：水蒸気圧を飽和の温度に翻訳することで、露・霧・雲から設備の結露まで同じ境界を読める。素朴な誤解：相対湿度低下は必ず水分減少、平均露点は瞬間の安全を保証、負の露点は異常。驚き：大阪実測では気温上昇と湿度低下にもかかわらず露点が上昇した。因果連鎖：分子相平衡→飽和圧→露点逆関数→時系列→表面との温度差→対策と再測定。読後の到達目標：①相対湿度と露点の違いを説明、②水蒸気圧と露点を換算、③設備の結露余裕と不確かさから判断保留条件を説明できる。
関連ID役割：
- WX.08：相対湿度：飽和圧に対する割合
- WX.09：絶対湿度：単位体積の水蒸気質量
- WX.11：水蒸気圧：露点と飽和平衡で対応
- WX.04：時別気温：相対湿度と露点差
- WX.12：現地気圧：混合比への変換
- WX.36：水蒸気圧不足量：飽和までの分圧差
- WX.41：湿球温度：蒸発冷却
- WX.33：視程：霧の判断

## 構成と字数
標準テーマとして12,000字を目標に選択。気象・設備を横断するが湿度全般は兄弟項目と分担。最低8,000字とは別。
実測本文字数（text/key、非空白）13234字。内訳 {'basic': 2769, 'theory': 4073, 'evaluation': 3250, 'practice': 3142}。4タブ各5章、P05は問題のみ。
意味タグ {'【最重要】': 4, '【原理】': 3, '【実務】': 4, '【注意】': 5, '【発見】': 5}。問い01～10の位置・回答：B01,B02,B03,B05,T01,T03,E01,E04,P03,P04（同章で回答）。T05 5例、P02 5事例。数式15、独自25問（5分類各5問）。
数値再計算：26℃/60%=17.6366℃、15℃露点のe=17.0198hPa、30℃で40.17%、w20=14.6656g/kg、w10=7.6202g/kg、差7.04535g/kg、除水25.3633kg/h、潜熱17.2611kW。LCL 8/7.8=1.026km。非線形平均e=27.31335hPa、逆算22.568℃。Q11～15：17.6℃、40%、28.8kg/h、0.75km、+5.8K/+0.5K/−19pt。その他Qも本文と対応確認。独立した専門校閲者なし。

## 図版審査
20点、現象断面、機器・センサー断面、体系図、理論グラフ、実測時系列、比較図。すべて自作。CairoSVGで360/390px相当のPNGを初稿19点ずつレンダリングし目視確認。改訂追加の1点も360/390pxで目視確認。細かい軸ラベルは小さめで拡大利用を推奨。実アプリのスマホ試験ではない。Matplotlib由来のDOCTYPE・style要素を除去して再検証。写真は気象庁地上気象観測と航空気象のページ、Vaisala製品解説を確認。写真の個別再配布権利未確認のため転載せず、自作の断面模式図と公式リンクで代替。
- can（B01、断面模式）：冷たい缶と凝結。左上の周囲条件→缶表面→外側の水滴を読む。数値は仮定。 根拠：自作／JMA, NWS。自作SVG、外部写真なし。360/390px静的レンダリング済。
- same-rh（B02、理論グラフ）：相対湿度と露点。各曲線を同じ湿度で右へ読むと露点も上がる。Magnus液水式による計算。 根拠：自作計算／MAG。自作SVG、外部写真なし。360/390px静的レンダリング済。
- dew-fog-cloud（B03、現象断面）：露・霧・雲の比較。左から物体表面、地表空気、上昇空気。縮尺なし。 根拠：自作／NWS。自作SVG、外部写真なし。360/390px静的レンダリング済。
- ice-water（B04、比較グラフ）：水面と氷面の飽和圧。同じ温度で液水曲線が氷曲線より上。過冷却水との比較。 根拠：自作計算／ICE。自作SVG、外部写真なし。360/390px静的レンダリング済。
- knowledge（B05、体系図）：湿度の指標変換。中心から各指標へ。追加変数が必要。概念図で実系列の直接接続を保証しない。 根拠：自作／MAG。自作SVG、外部写真なし。360/390px静的レンダリング済。
- saturation（T01、理論グラフ）：等分圧冷却と飽和圧。30℃から15℃へeを保って冷却する仮定。曲線に到達する点が露点。 根拠：自作計算／MAG。自作SVG、外部写真なし。360/390px静的レンダリング済。
- mixing（T02、理論グラフ）：全圧と混合比。露点が同じでも全圧で混合比が違う。理想混合気体・液水基準。 根拠：自作計算／本文T02。自作SVG、外部写真なし。360/390px静的レンダリング済。
- mirror（T03、測定装置断面）：冷却鏡式露点計。光源→鏡面→受光器、鏡面温度を測る。構造を単純化。 根拠：自作／VAIS。自作SVG、外部写真なし。360/390px静的レンダリング済。
- capacitive（T03、センサー断面）：静電容量型湿度計。上部から水分が吸着し誘電率が変わる模式。実製品の構造・縮尺ではない。 根拠：自作／JMAAIR, VAIS。自作SVG、外部写真なし。360/390px静的レンダリング済。
- uncertainty（T04、感度グラフ）：湿度誤差の感度。気温25℃一定、湿度だけ±2ポイント。低湿度で変化が大きい。 根拠：自作計算／MAG。自作SVG、外部写真なし。360/390px静的レンダリング済。
- lcl（T05、鉛直グラフ）：持ち上げ凝結高度の概算。地表28℃・露点20℃、仮定の低下率。交点が約1km。 根拠：自作計算／本文T05。自作SVG、外部写真なし。360/390px静的レンダリング済。
- nonlinear（T05、集計比較）：非線形変換と平均。等時間の2標本を仮定。第3棒と第4棒は異なる。 根拠：自作計算／MAG。自作SVG、外部写真なし。360/390px静的レンダリング済。
- osaka-temp（E03、実測時系列）：大阪の気温と露点。公表1～24時の24正時値をそのままプロット。気温は昼に上昇、露点は夕方に低下。 根拠：気象庁 過去の気象データ検索（DATA）、自作グラフ。自作SVG、外部写真なし。360/390px静的レンダリング済。
- osaka-rh（E03、実測時系列）：大阪の相対湿度。同じ日の正時湿度。気温・露点の図と時間を合わせて読む。 根拠：気象庁 過去の気象データ検索（DATA）、自作グラフ。自作SVG、外部写真なし。360/390px静的レンダリング済。
- hidden-risk（E04、時間グラフ）：平均露点と瞬間結露。12時間ずつ8℃・16℃、表面14℃の仮定。赤い範囲が負の余裕。 根拠：自作／本文E04。自作SVG、外部写真なし。360/390px静的レンダリング済。
- coil（P01、機器断面）：空調コイルと凝結水。流れを左から右へ、凝結水は下へ。実コイルの性能・縮尺なし。 根拠：自作／EPA。自作SVG、外部写真なし。360/390px静的レンダリング済。
- pipe（P02、配管断面）：冷水配管の断熱と防湿。外周から内部への湿気侵入経路を示す。縮尺なし。 根拠：自作／EPA。自作SVG、外部写真なし。360/390px静的レンダリング済。
- pressure-dew（P02、圧力グラフ）：圧力露点と圧力。混合比3g/kg乾燥空気、理想気体・凝結なしの仮定。実圧縮工程の予測ではない。 根拠：自作計算／本文T02、VAIS。自作SVG、外部写真なし。360/390px静的レンダリング済。
- margin（E05、不確かさ比較）：結露余裕と誤差幅。各値と仮定の±1Kの幅を読む。ゼロをまたぐと符号を確定できない。 根拠：自作／本文T04,E05。自作SVG、外部写真なし。360/390px静的レンダリング済。

- osaka-threshold（E03、実測からの閾値比較）：大阪の正時露点と仮定表面23℃との差。正の赤棒17、負の青棒7。表面温度は仮定。DATA公表値を加工、自作SVG、360/390px静的レンダリングと目視確認済。

## 出典・主張対応（確認日2026-12-08）
公開ページ・検索取得の該当箇所を照合。全資料の全文通読や規格・過去問の原本照合は未実施。AE96は書誌・概要確認、式の係数はMAGの付録Dで照合。
- JMA：気温、湿度／露点温度の定義／https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html
- OM：Weather Forecast API／Hourly Weather Variables: dew_point_2m／https://open-meteo.com/en/docs
- ARCH：Historical Weather API／Hourly Weather Variables: dew_point_2m／https://open-meteo.com/en/docs/historical-weather-api
- NWS：Dew Point vs Humidity／露点と相対湿度の差／https://www.weather.gov/arx/why_dewpoint_vs_humidity
- GLOSS：Glossary: DEW／露と露点の定義／https://forecast.weather.gov/glossary.php?word=DEW
- DRY：Temperature - Dry Bulb/Wet Bulb/Dew Point／湿球と露点、凝結潜熱／https://www.weather.gov/source/zhu/ZHU_Training_Page/definitions/dry_wet_bulb_definition/dry_wet_bulb.html
- MAG：Determining precipitable water vapour from upper-air temperature, pressure and geopotential height／Alduchov–Eskridge式の係数を掲載／https://doi.org/10.1002/qj.4609
- ICE：A Simple Accurate Formula for Calculating Saturation Vapor Pressure of Water and Ice／水・氷の飽和圧近似と適合範囲／https://doi.org/10.1175/jamc-d-17-0334.1
- JMAOBS：地上気象観測／通風筒、気温・湿度・露点の観測／https://www.jma.go.jp/jma/kishou/know/chijyou/surf.html
- JMAAIR：航空機の運航と航空気象／静電容量式湿度計から露点算出／https://www.data.jma.go.jp/chubu-airport/ymyx/for_aircraft_operation.html
- VAIS：Dew point sensing technologies and their performance differences in compressed air applications／冷却鏡・容量型センサーと汚染／https://www.vaisala.com/en/application-note/dew-point-sensing-technologies-and-their-performance-differences-compressed-air-applications
- EPA：Moisture Control Guidance for Building Design, Construction and Maintenance／Moisture Control Principle #2: Manage Condensation／https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=P100HF07.TXT
- DATA：過去の気象データ検索 大阪 2025年8月1日 1時間ごとの値／1～24時の気温、露点温度、湿度、風向／https://www.data.jma.go.jp/stats/etrn/view/hourly_s1.php?block_no=47772&day=01&month=8&prec_no=62&view=&year=2025
- AE96：Improved Magnus Form Approximation of Saturation Vapor Pressure (Alduchov & Eskridge, 1996)／35(4), 601–609：書誌と概要を確認、係数はMAG Appendix Dと照合／https://journals.ametsoc.org/view/journals/apme/35/4/1520-0450_1996_035_0601_imfaos_2_0_co_2.xml
- JMARIGHTS：気象庁ホームページについて／公共データ利用規約第1.0版、加工・出典表示／https://www.jma.go.jp/jma/kishou/info/coment.html

- RIC：WMO RIC Japan、Relative Humidity欄とCMCの脚注（更新2026-06-04）。露点校正の0.12℃、0.09℃は校正能力の不確かさであり現場精度ではない。https://community.wmo.int/site/knowledge-hub/programmes-and-initiatives/instruments-and-methods-of-observation-programme-imop/regional-instrument-centres/ric-japan
- DOE：米国エネルギー省、2019-05-03、Project Objective。液体デシカントによる潜熱処理の研究紹介。個々の施設での省エネ率は未確認、数値を転用しない。https://www.energy.gov/cmei/buildings/articles/novel-solar-absorption-cooling-system-reduce-peak-loads

## 実測分析
DATAの2025-08-01 大阪（地点47772）1～24時JSTの公表値。気温、露点、相対湿度の24標本、欠測なし。平均23.2333℃、範囲21.2～24.6℃。観測はPortalのモデル値と比較混合しない。出典：気象庁 過去の気象データ検索（本文DATA）。グラフは本制作で加工。気象庁公開利用規約を参照。
露点24値：24.1,23.3,22.6,23.1,23.3,23.3,23.9,23.7,23.9,23.9,23.9,23.8,24.6,23.9,24.3,24.0,23.7,24.0,21.5,21.2,21.2,21.7,22.3,22.4。単純平均、欠測補間なし。品質記号がある別日には別途処理。長期分布・因果推定なし。

追加の再計算：中央値23.7℃、1～18時23.7388889℃、19～24時21.7166667℃、母標準偏差0.9902301K、23℃を超える標本17/24＝70.8333%。標本割合であって時間率・結露実測ではない。校正の合成例√(0.1²+0.3²)=0.31623K、拡張0.63246K。筐体の過渡応答の閾値到達30ln(15/7)=22.8642分（仮定）。既存の25問・計算例は初稿から変更なし。新規図の符号と17/24を照合。

## 検査（revision 2）
実行：python validate.py --snapshot --pack /mnt/data/wx10_pack2
```json
{
  "result": "PASS",
  "basis": "bundled snapshot; latest not verified",
  "items": [
    {
      "id": "WX.10",
      "revision": 2,
      "status": "作成中",
      "characters_text_key": 13236,
      "math_blocks": 15,
      "figures": 20,
      "quizzes": 25,
      "references": 17
    }
  ],
  "limitations": "Structural checks only; not scientific, source or rendering verification. Snapshot mode does not verify current revision or compatibility."
}
```
実行：python editorial_validate.py --snapshot --pack /mnt/data/wx10_pack2
```json
{
  "structural": "PASS",
  "editorial_mechanical": "PASS",
  "basis": "snapshot; live revision unverified",
  "items": [
    {
      "id": "WX.10",
      "tier": "standard",
      "result": "PASS",
      "characters": {
        "basic": 2769,
        "theory": 4073,
        "evaluation": 3250,
        "practice": 3142
      },
      "total": 13234,
      "minimum_total": 8000,
      "standard_target": 12000,
      "target_is_advisory": true,
      "tag_counts": {
        "【最重要】": 4,
        "【原理】": 3,
        "【実務】": 4,
        "【注意】": 5,
        "【発見】": 5
      },
      "quizzes": 25,
      "figures": 20,
      "issues": []
    }
  ],
  "limitations": "No scientific, originality, evidence, human review or live rendering certification."
}
```

## 編集自己審査（独立審査ではない）
初稿88点から再審査。基準を満たすための単なる加点ではなく、追加記述と新規図の検証に基づく。

|評価軸|初稿|改訂|根拠・残課題|
|---|---:|---:|---|
|科学|18|18|既存の相平衡・逆関数・数値照合に加え、過渡モデルの仮定、校正と現場誤差の区別。原論文全文・高圧非理想補正は未確認。|
|文章|18|18|中心命題を維持し、平均と中央値の違い、停止後の結露時間という新たな発見を追記。歴史の原典は未確認。|
|専門|13|14|CMCの具体例と合成・拡張不確かさ、集中熱容量モデルまで展開。連成熱湿気解析は未実施。|
|視覚|12|12|20点、追加図の符号・軸・単位・360/390px目視を確認。既存の細字と実サイト未検証を残す。|
|実務|9|9|冷えた筐体の閾値到達時刻と乾燥完了の区別を追記。個別施設の仕様値は未確認。|
|データ|9|10|実測全24値の再現に加え、中央値・区間平均・標準偏差・閾値標本割合を再計算。仮定と実測、標本割合と時間率を区別。長期気候分布は対象外。|
|問題|5|5|既存25問の分類・根拠・参照章を維持。独自作問。|
|出典|4|4|WMO、DOEの該当公開本文を追加確認し17件。原論文全文の独立精査未実施。|
|合計|88|90|自己審査の必要得点を満たす。独立審査、本番適用承認とは異なる。|

## 実画面・統合
- 個別記事の参照用HTMLを生成（納品ZIP外）。Chromium/Playwrightで360/390/1280px、ライト・ダーク、タブ、図、MathJax、問題の試験を企図したが、file:// とローカルHTTPの両方が ERR_BLOCKED_BY_ADMINISTRATOR で遷移不能。ブラウザー描画試験は未実施、PASSとはしない。
- 静的SVGレンダリング：20点、360/390px目視確認済み。Wikipedia、4タブ、意味色5種、MathJax、実アプリ画像、スマホ・暗色、他機能、現在値、学習状態、キャッシュの実画面は未確認。
- 公開GitHubのルートページを確認したが、個別本文、status、ディレクトリの取得は不成功。git ls-remoteもDNS解決失敗。現行最大revisionと基盤5.2.8の実適用を確認できないため、本番へ無条件上書き不可。revision 2は初稿1に対する暫定改訂番号。
- 判定：構造PASS、編集機械PASS、編集自己審査90点（得点基準PASS）、表示未検証、統合承認未実施。重大な未確認事項が残るのでstatusは作成中を維持。条件付き適用候補。
- ZIPは本文/status・20 SVG・3 notesのみ。共有ファイル、参照用HTML、試験スクリプトは同梱しない。

## 第3回検証（2026-12-08 JST、本文revision 2維持）
- 公開mainのworld500_catalog.jsonでWX.10・露点温度・WX・℃・adapter_unverified・jma_obs候補を確認。同梱snapshotの該当レコードと一致。現行台帳の取得定義全体は未照合。実際の保存系列は未確認。候補jma_obsとsnapshotのモデル経路を混同しない。
- https://github.com/SatoshiSuzuki3104/study-portal/blob/main/world500_catalog.json （WX.10該当行）
- https://github.com/SatoshiSuzuki3104/study-portal/blob/main/world-encyclopedia.js （公開コードのバージョン定数5.2.8、Wikipedia導入、4タブ、rich526、学習状態描画を確認）。公開ソースのrich526はkeyを単一のworld526-keyクラスで描画しており、5色のタグ別分岐を確認できない。意味色の本番受入は不合格。個別制作契約に従い共有コードは変更しない。
- https://github.com/SatoshiSuzuki3104/study-portal/blob/main/CHANGELOG.md （5.2.8基盤の変更記録と本番未検証事項を確認）。公開ソースの存在確認はGitHub Pagesへの配信確認ではない。
- 個別items/WX.10.json、status/WX.10.json、現行ledger本文、Pagesの取得は不成功。404/不存在とは判断しない。現行最大revision未確定。
- ローカル参考HTMLをPlaywright Chromiumに直接読み込み、SVGを埋め込み、ローカルMathJax 3のtex-svg-full.jsを読み込んで試験。実アプリそのものではない。各画面でWikipedia展開・4タブ切替・20章・全20図読み込み・15数式のSVG描画・25問題の存在および実務タブ先頭問題の展開・5色のcomputed style相違・文書全体の横はみ出しなし・ページ例外なしを確認。実サイトの学習状態・現在値・キャッシュ・他機能は未実施。

|幅|テーマ|タブ|章|図|数式|問題数|意味色|横はみ出し|ページ例外|
|---|---|---:|---:|---:|---:|---:|---:|---|---|
|360px|light|4|20|20|15|25|5|なし|なし|
|360px|dark|4|20|20|15|25|5|なし|なし|
|390px|light|4|20|20|15|25|5|なし|なし|
|390px|dark|4|20|20|15|25|5|なし|なし|
|1280px|light|4|20|20|15|25|5|なし|なし|
|1280px|dark|4|20|20|15|25|5|なし|なし|

判定：本文・自己審査（90点）を維持。ローカル参考画面PASS、公開マスタの対象レコード一致、公開描画コード5.2.8確認済み。本番5色処理未実装・個別現行revision未確認・本番実画面未試験のため、統合承認不可・status作成中・条件付き候補。第3回検証は本文変更なしのため本文/status revision 2を維持する。適用前に対象の現行本文/statusおよび基盤の確認が必須。

再実行 validate.py --snapshot --pack /mnt/data/wx10_pack3
```json
{
  "result": "PASS",
  "basis": "bundled snapshot; latest not verified",
  "items": [
    {
      "id": "WX.10",
      "revision": 2,
      "status": "作成中",
      "characters_text_key": 13236,
      "math_blocks": 15,
      "figures": 20,
      "quizzes": 25,
      "references": 17
    }
  ],
  "limitations": "Structural checks only; not scientific, source or rendering verification. Snapshot mode does not verify current revision or compatibility."
}
```

再実行 editorial_validate.py --snapshot --pack /mnt/data/wx10_pack3
```json
{
  "structural": "PASS",
  "editorial_mechanical": "PASS",
  "basis": "snapshot; live revision unverified",
  "items": [
    {
      "id": "WX.10",
      "tier": "standard",
      "result": "PASS",
      "characters": {
        "basic": 2769,
        "theory": 4073,
        "evaluation": 3250,
        "practice": 3142
      },
      "total": 13234,
      "minimum_total": 8000,
      "standard_target": 12000,
      "target_is_advisory": true,
      "tag_counts": {
        "【最重要】": 4,
        "【原理】": 3,
        "【実務】": 4,
        "【注意】": 5,
        "【発見】": 5
      },
      "quizzes": 25,
      "figures": 20,
      "issues": []
    }
  ],
  "limitations": "No scientific, originality, evidence, human review or live rendering certification."
}
```

---

# WX.10 露点温度 r3 検証

基準main 4d43303e47180b4e1800b6ca6fb216a80740d5a9。単位 ℃、revision 2→3、status 作成中。

| 段階 | 字数（数式・問題含む場合あり） | 図 | 問題 | 数式 |
|---|---:|---:|---:|---:|
| L1 | 151 | 1 | — | — |
| L2 | 878 | 3 | — | — |
| L3 | 4644 | 7 | 5 | 9 |
| L4 | 16828 | 20 | 25 | 15 |

4タブ20章を保持。章・ブロック・図ID・出典参照、本文/statusの整合、段階字数、原本とreferencesの完全一致を検査。基準mainで全図版パスの実在確認済み。既存出典の気象庁原典ページを2026-12-08に再取得し一部数値を照合。全数値・出典・図の権利の独立再監査は未完。現行台帳の系列とアダプタを確認し、実測とモデル・派生値を区別。現在保存値の真正性は保証しない。既存図版を利用、新規素材なし。

品質90点以上・完成認定は保留（原典・図版・実画面の独立監査未完）。ローカルvalidate.py・Node・Playwright未実行（GitHub直接clone不可）。CIはPRで別途確認。PC/iPad/スマホ実機・テーマ・Pages未確認。

変更：items/WX.10.json、status/WX.10.json、notes/WX.10/CHANGELOG.md、notes/WX.10/VALIDATION.mdのみ。

出典：
- 気温、湿度: https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html
- Weather Forecast API: https://open-meteo.com/en/docs
- Historical Weather API: https://open-meteo.com/en/docs/historical-weather-api
- Dew Point vs Humidity: https://www.weather.gov/arx/why_dewpoint_vs_humidity
- Glossary: DEW: https://forecast.weather.gov/glossary.php?word=DEW
- Temperature - Dry Bulb/Wet Bulb/Dew Point: https://www.weather.gov/source/zhu/ZHU_Training_Page/definitions/dry_wet_bulb_definition/dry_wet_bulb.html
- Determining precipitable water vapour from upper-air temperature, pressure and geopotential height: https://doi.org/10.1002/qj.4609
- A Simple Accurate Formula for Calculating Saturation Vapor Pressure of Water and Ice: https://doi.org/10.1175/jamc-d-17-0334.1
- 地上気象観測: https://www.jma.go.jp/jma/kishou/know/chijyou/surf.html
- 航空機の運航と航空気象: https://www.data.jma.go.jp/chubu-airport/ymyx/for_aircraft_operation.html
- Dew point sensing technologies and their performance differences in compressed air applications: https://www.vaisala.com/en/application-note/dew-point-sensing-technologies-and-their-performance-differences-compressed-air-applications
- Moisture Control Guidance for Building Design, Construction and Maintenance: https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=P100HF07.TXT
- 過去の気象データ検索 大阪 2025年8月1日 1時間ごとの値: https://www.data.jma.go.jp/stats/etrn/view/hourly_s1.php?block_no=47772&day=01&month=8&prec_no=62&view=&year=2025
- Improved Magnus Form Approximation of Saturation Vapor Pressure (Alduchov & Eskridge, 1996): https://journals.ametsoc.org/view/journals/apme/35/4/1520-0450_1996_035_0601_imfaos_2_0_co_2.xml
- 気象庁ホームページについて: https://www.jma.go.jp/jma/kishou/info/coment.html
- RIC Japan: https://community.wmo.int/site/knowledge-hub/programmes-and-initiatives/instruments-and-methods-of-observation-programme-imop/regional-instrument-centres/ric-japan
- Novel Solar Absorption Cooling System to Reduce Peak Loads: https://www.energy.gov/cmei/buildings/articles/novel-solar-absorption-cooling-system-reduce-peak-loads
