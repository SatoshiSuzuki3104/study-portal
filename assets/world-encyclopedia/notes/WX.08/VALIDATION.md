# WX.08 相対湿度｜v3.1 制作審査

## 照合・適用条件
- 正式ID WX.08／相対湿度／単位 %／category WX。基準 commit 3febbd3f1ddc66e522839da1e73ac5796b43b8de（5.2.7）、想定基盤 5.2.8。snapshotのcatalog・ledgerのSHA検査合格。
- マスタは候補 jma_obs、台帳の具体的routesは om_hourly/om_hourly_archive の relative_humidity_2m、FCST/ANALYSIS、mean。接続・保存・表示は未実証。気象庁実測とは区別。
- manifestの旧項目は未作成、file=null。暫定revision 1。2026-12-08にGitHubの公開トップページへアクセスしたが現行個別本文/statusのURL取得不能。不存在とは扱わない。最新マスタ・旧本文・revision・基盤の照合は未完了。最新版に対する適用承認なし。
- 標準項目。目標12,000字（熱力学・計測・空調・設備の接続を扱うため）。最低8,000字と目標は別。色や表示の未試験のため status=作成中。既存公開記事を上書きしない。

## 編集設計
中心命題：相対湿度は絶対的水分量ではなく温度依存の飽和に対する比。意外性：冬5℃90％より夏30℃50％のほうが水蒸気圧・体積水蒸気量が大きい。素朴な誤解：湿度が高いほど水分が多い、100％なら雨、暖房で水分が消える。因果：相平衡→es(T)→RH→センサーと集計→露点と局所温度→建築・電気設備判断。読後の能力：温湿度からeを復元し変化を分離、表面結露リスク評価、系列と品質条件を区別。

近接ID：WX.04は時別気温（分母の温度）、WX.09は体積水蒸気質量、WX.10は露点（凝結温度）、WX.11は分圧、WX.12は現地全圧、WX.13は海面更正気圧（現地圧と混同しない）。マスタ照合済み、related_metricsと一致。

## 内容審査
- 4タブ×5章、20章、P05独自問題25問（基礎・原理・計算読解・実務・考察各5問）。本文文字数は非空白text/keyのみ。問題・数式注・図注・Wikipediaは別。20章のうちP05は問題専用。
- 問い01 B01、02 B02、03 B03、04 B05、05 T01、06 T03、07 E01、08 E04、09 P03、10 P04。計算例01–05 T05、事例01–05 P02。
- 計算再確認：es(5)=8.7231, es(20)=23.3828, es(25)=31.6778, es(30)=42.4307 hPa。固定eで20→30℃のRH=27.554％、25℃60％の露点約16.7℃、20℃60％から感部21℃で56.412％、7時刻の100e/esと掲載RHの差の絶対最大0.124ポイント。RH57/63％の露点15.891/17.466℃。計算問題11–15は60.0％、29.70hPa、12.67hPa、38.8％、−29ポイント、Q17=75％。他の問題は章記述・適用条件と突合。丸めは本文で明示。
- 低温・氷面、非理想性、圧力変化、温度偏り、欠測、日界、予報・解析・実測、相関、局所差を記述。法令・規格の個別数値閾値は未確認なので断定しない。資格関連度は編集評価であり出題頻度ではない。実在過去問番号は未収録。

## 原典・再現性
以下の公開HTMLを2026-12-08にウェブ参照。Wikipedia日英「湿度／Humidity」は導入用、独自要約・転載なし。FAO式は液水面の近似で、本文の他の導出・模式図・仮想事例は著者の説明。

|参照ID|主張・資料箇所|留意|
|---|---|---|
|JMA|気温、湿度（予報用語）：湿度、日平均、露点 [原典](https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html)|2026-12-08参照。個別製品・現行Portal実装の証明ではない。|
|SENSOR|地上気象観測の概要：測器(1)(2)、通風筒、静電容量湿度計（実物写真リンクあり） [原典](https://www.data.jma.go.jp/kousou/obs_second_div/surface/index.html)|2026-12-08参照。個別製品・現行Portal実装の証明ではない。|
|OM|Weather Forecast API：Hourly Weather Variables: relative_humidity_2m [原典](https://open-meteo.com/en/docs)|2026-12-08参照。個別製品・現行Portal実装の証明ではない。|
|OMH|Historical Weather API：Hourly Weather Variables: relative_humidity_2m [原典](https://open-meteo.com/en/docs/historical-weather-api)|2026-12-08参照。個別製品・現行Portal実装の証明ではない。|
|FAO|FAO Irrigation and Drainage Paper 56, Chapter 3 Meteorological data：Air humidity; equations 11, 14–16, vapour pressure deficit [原典](https://www.fao.org/4/X0490E/x0490e07.htm)|2026-12-08参照。個別製品・現行Portal実装の証明ではない。|
|FAOT|Annex 2. Meteorological tables：Table 2.3 saturation vapour pressure [原典](https://www.fao.org/4/X0490E/x0490e0j.htm)|2026-12-08参照。個別製品・現行Portal実装の証明ではない。|
|NWS|Dew Point vs Humidity：dew point and RH [原典](https://www.weather.gov/arx/why_dewpoint_vs_humidity)|2026-12-08参照。個別製品・現行Portal実装の証明ではない。|
|EPA|A Brief Guide to Mold, Moisture and Your Home：Moisture and Mold Prevention and Control Tips [原典](https://www.epa.gov/mold/brief-guide-mold-moisture-and-your-home)|2026-12-08参照。個別製品・現行Portal実装の証明ではない。|
|WBGT|当サイトで提供する暑さ指数（WBGT）について：観測条件・生活の場・留意事項 [原典](https://www.wbgt.env.go.jp/wbgt_detail.php)|2026-12-08参照。個別製品・現行Portal実装の証明ではない。|
|DATA|大阪（大阪府）2024年8月31日（1時間ごとの値）：気温・蒸気圧・湿度の抽出7正時 [原典](https://www.data.jma.go.jp/stats/etrn/view/hourly_s1.php?block_no=47772&day=31&month=08&prec_no=62&view=p1&year=2024)|2026-12-08参照。個別製品・現行Portal実装の証明ではない。|

実データ：DATAから大阪、2024-08-31、JST、1・7・10・14・17・19・22時、気温・相対湿度・蒸気圧を抽出。E03の小表（時刻・T・RH・e）を転記し、FAO式でRHを再計算。対象7点に欠測記号なし。未抽出時刻を補間・0埋めせず、日平均や日極値と呼ばない。10→19時のe固定反実仮想は86.959％、実際67％。原因の完全分離は不可。出典データの改訂可能性あり。現在値をJSONに保存していない。

## 図版監査
22点全て自作SVG、実物写真ではない。公式の通風筒外観写真をSENSOR掲載ページで発見したが再配布条件を個別確認していないため転載せず原典URLを提示。図の種類は関数グラフ、比較、時系列、散布図、等値線、装置断面、空間断面、体系図、流れ図。全図を390px幅でPNG変換し一覧目視、360px幅で変換成功。目視では致命的なラベル欠落なし。最初の検査のSVG style要素と逆温度軸の欠字を修正。各図のスマホ実機表示・拡大・暗色モードは未試験。背景白の静的図。

|図ID|章|教育目的・読む順序・根拠と仮定|
|---|---|---|
|sat|B01|飽和水蒸気圧の温度曲線。左から右へ温度を上げると飽和水蒸気圧は急増する。FAOの液水面近似式、実測ではない。 自作教育図／FAO 式11。自作、静的図。|
|comparison|B01|冬の90％と夏の50％。二つの仮想空気を比較。水蒸気圧は低RHの30℃側が大きい。 自作教育図／FAO 式11。自作、静的図。|
|diurnal|B03|定水蒸気圧の日変化。e=15hPa、T=25+5cos(2π(h−15)/24)℃の仮想曲線。RHのみを表示し、気温ピークは15時。 自作教育図／FAO 式11。自作、静的図。|
|vpd|B04|飽差と気温の関係。同じRHでも高温ほど飽差が大きい。蒸発速度そのものではない。仮想計算。 自作教育図／FAO 飽差。自作、静的図。|
|clapeyron|T01|逆絶対温度と飽和圧の対数。液水面近似式から算出。定潜熱近似ではほぼ直線となる。 自作教育図／FAO 式11・熱力学導出。自作、静的図。|
|contours|T02|RHの等値線。温度とeの交点がどの等RH線にあるか読む。100％線は液水面飽和。 自作教育図／FAO 式11。自作、静的図。|
|bias|T04|感部の温度偏り。真の空気20℃・60％、e一定で感部温度だけ変化した仮想計算。 自作教育図／FAO 式11。自作、静的図。|
|response|T04|一次遅れの応答。40％から80％へ真値が変化した仮想モデル。1τで変化の63％。 自作教育図／本文T04 一次応答。自作、静的図。|
|average|E02|平均演算と比の非可換性。20℃と30℃、各e=11.69hPaの二標本。日平均の公式定義とは別。 自作教育図／FAO 式11。自作、静的図。|
|observed-rh|E03|大阪の実測RH七標本。1・7・10・14・17・19・22時。点のみ、未抽出時刻を補間しない。 自作教育図／DATA 気象庁時別値。自作、静的図。|
|observed-e|E03|大阪の実測水蒸気圧七標本。10時32.3hPaから19時24.9hPa。未抽出時刻は補間しない。 自作教育図／DATA 気象庁時別値。自作、静的図。|
|map|B02|湿度関連指標の体系。気温とRHから水蒸気圧、eから露点、eと気温から体積絶対湿度へ。実際の系列接続ではない。 自作教育図／FAO・同梱観測マスタ。自作、静的図。|
|surface|B03|室内平均と冷たい窓表面。室内25℃・60％、表面14℃の仮想断面。水滴は凝結を表す。縮尺不同。 自作教育図／FAO・EPA。自作、静的図。|
|phase|T01|液面の動的平衡。液面を出る分子と戻る分子。平衡では平均の移動量が釣り合う。分子数・長さは模式。 自作教育図／FAO 相平衡。自作、静的図。|
|capacitor|T03|静電容量式湿度感部。吸湿による誘電特性の変化を測る概念断面。電極は透湿・櫛形等の実装があり特定製品の図ではない。 自作教育図／SENSOR 高層気象台。自作、静的図。|
|shield|T03|通風筒の断面。遮熱筒内で温湿度を測り、送風で周囲空気と熱交換する。高層気象台の説明をもとにした模式図。 自作教育図／SENSOR 高層気象台。自作、静的図。|
|psychro|T03|乾球と湿球。25℃・20℃を仮定した乾湿計。湿球の布から蒸発して冷える。縮尺不同。 自作教育図／FAO 式15–16。自作、静的図。|
|mix|T05|二つの空気流の混合。水分質量収支で混合比を計算。温度を25℃近似した例で、RH平均とは異なる。 自作教育図／本文T05・FAO。自作、静的図。|
|drying|P01|材料表面の乾燥。水分移動と熱供給を示す模式断面。蒸発速度は風、温度、含水率にも依存。 自作教育図／FAO 蒸発と潜熱。自作、静的図。|
|ventilation|P02|冬の換気と加熱。定圧近似、外気の水蒸気圧は室内より小さい。外気導入の必要量は別途評価。 自作教育図／FAO 式11・本文P02。自作、静的図。|
|coil|P02|冷却コイルの除湿。出口を15℃飽和近傍とした仮想例。凝結水はドレンへ。実機出口は一様でない。 自作教育図／FAO・本文P02。自作、静的図。|
|cabinet|P03|受変電室の局所結露。盤内外の温湿度と冷面温度は別の測定量。配置・機器は仮想であり施工指示ではない。 自作教育図／本文P03・EPA。自作、静的図。|

## 検査結果
実行：
- `python validate.py --snapshot --pack <展開ディレクトリ>`
- `python editorial_validate.py --snapshot --pack <展開ディレクトリ>`

両方PASS（最新repoではなくsnapshot）。自動検査は内容の真実性・独創性・実表示を保証しない。

```json
{
  "result": "PASS",
  "basis": "bundled snapshot; latest not verified",
  "items": [
    {
      "id": "WX.08",
      "revision": 1,
      "status": "作成中",
      "characters_text_key": 12217,
      "math_blocks": 13,
      "figures": 22,
      "quizzes": 25,
      "references": 10
    }
  ],
  "limitations": "Structural checks only; not scientific, source or rendering verification. Snapshot mode does not verify current revision or compatibility."
}
{
  "structural": "PASS",
  "editorial_mechanical": "PASS",
  "basis": "snapshot; live revision unverified",
  "items": [
    {
      "id": "WX.08",
      "tier": "standard",
      "result": "PASS",
      "characters": {
        "basic": 2409,
        "theory": 4184,
        "evaluation": 2579,
        "practice": 3034
      },
      "total": 12206,
      "minimum_total": 8000,
      "standard_target": 12000,
      "target_is_advisory": true,
      "tag_counts": {
        "【最重要】": 3,
        "【原理】": 4,
        "【実務】": 4,
        "【注意】": 6,
        "【発見】": 5
      },
      "quizzes": 25,
      "figures": 22,
      "issues": []
    }
  ],
  "limitations": "No scientific, originality, evidence, human review or live rendering certification."
}
```

## 編集自己審査（独立した人間による審査なし）
|軸|得点|根拠・欠点・改善余地|
|---|---:|---|
|科学|19/20|比と温度、熱力学導出、相平衡、数値再計算。氷面は概念に限定、精密式を追加する余地。|
|文章|18/20|冬夏の逆転から現場へ因果を接続。歴史の原典未確認のため発明史は限定。|
|専門|14/15|理想気体、クラペイロン、乾湿計、校正、誤差伝播。個別規格・実測校正は未確認。|
|視覚|13/15|独立22図、複数形式、390px静的確認。写真転載なし、実機暗色・ズーム未試験。|
|実務|9/10|5ケース、庁舎空調・配電盤の監視・安全条件。個別機器の仕様と工事要領は別確認。|
|データ|8/10|実測7点と反実仮想。全日・複数季節、現行Portal取得値との検証は未実施。|
|問題|5/5|25問独自、各章参照、計算再確認。|
|出典|4/5|原典10件＋Wikipedia両言語。歴史・精密規格未確認。写真の再配布条件未確認。|
|合計|90/100|自己審査に限る。90点の必要条件を満たすが実画面・最新統合未実施により完成認定しない。|

## 表示・統合の判定
構造PASS、編集機械PASS、自己審査90/100、SVG単体変換PASS（360/390幅）。Wikipedia位置・4タブ・5色の実表示・数式組版・スマホ・ダーク・オフライン・現在値・学習状態・キャッシュ・他機能：すべてPortal実画面では未実施。統合承認なし。条件付き候補、statusは作成中。公開済み記事は上書きしない。最新リポジトリに対し再検査し適用可否を判断する。共有ファイルは一切含めない。

## 2026-12-08 追加照合（公開GitHub）
- 公開mainの `world-encyclopedia.js` のバージョン定数5.2.8と個別本文/statusの読込処理を確認。これは公開ソースの確認であり、Pagesへの配信・実画面の確認ではない。
- 公開mainの `world500_catalog.json` の WX.08 のID、名称、単位、分類、candidate_source=jma_obs、stage=adapter_unverified は同梱基準と一致。
- 公開mainの `assets/world-encyclopedia/manifest.json` の WX.08 は未作成、file=null。旧分類本文の登録がないことを確認したが、個別本文/statusはアクセス不能であり存在の有無・最大revisionは確定できない。暫定revision 1を維持する。
- 公開レンダラーの rich526 はすべてのkeyを同じ world526-key クラスへ渡す。5色意味タグ別の分類処理が確認できず、制作契約05の色分けは未適用と判定。MathJaxによる数式描画経路は確認したが実画面での成功は未検証。共有コードは個別制作契約により変更しない。
- GitHub Pages URL、個別ファイルURLおよびAPIへの取得を試行したがアクセス不能。公開画面試験・個別競合確認・色分け基盤の適用が残る。作成中・条件付き候補を維持し、完成とは扱わない。
- 元の納品ZIPを新規展開し、同梱基準で構造検査・編集機械検査を再実行し双方PASS。最新版全ファイルによる検査ではない。
- 確認先：https://github.com/SatoshiSuzuki3104/study-portal/blob/main/world-encyclopedia.js 、https://github.com/SatoshiSuzuki3104/study-portal/blob/main/world500_catalog.json 、https://github.com/SatoshiSuzuki3104/study-portal/blob/main/assets/world-encyclopedia/manifest.json

---

# WX.08 相対湿度 r2 検証

基準main 4d43303e47180b4e1800b6ca6fb216a80740d5a9。単位 %、revision 1→2、status 作成中。

| 段階 | 字数（数式・問題含む場合あり） | 図 | 問題 | 数式 |
|---|---:|---:|---:|---:|
| L1 | 154 | 1 | — | — |
| L2 | 981 | 3 | — | — |
| L3 | 4381 | 7 | 5 | 7 |
| L4 | 15762 | 22 | 25 | 13 |

4タブ20章を保持。章・ブロック・図ID・出典参照、本文/statusの整合、段階字数、原本とreferencesの完全一致を検査。基準mainで全図版パスの実在確認済み。既存出典の気象庁原典ページを2026-12-08に再取得し一部数値を照合。全数値・出典・図の権利の独立再監査は未完。現行台帳の系列とアダプタを確認し、実測とモデル・派生値を区別。現在保存値の真正性は保証しない。既存図版を利用、新規素材なし。

品質90点以上・完成認定は保留（原典・図版・実画面の独立監査未完）。ローカルvalidate.py・Node・Playwright未実行（GitHub直接clone不可）。CIはPRで別途確認。PC/iPad/スマホ実機・テーマ・Pages未確認。

変更：items/WX.08.json、status/WX.08.json、notes/WX.08/CHANGELOG.md、notes/WX.08/VALIDATION.mdのみ。

出典：
- 気温、湿度（予報用語）: https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html
- 地上気象観測の概要: https://www.data.jma.go.jp/kousou/obs_second_div/surface/index.html
- Weather Forecast API: https://open-meteo.com/en/docs
- Historical Weather API: https://open-meteo.com/en/docs/historical-weather-api
- FAO Irrigation and Drainage Paper 56, Chapter 3 Meteorological data: https://www.fao.org/4/X0490E/x0490e07.htm
- Annex 2. Meteorological tables: https://www.fao.org/4/X0490E/x0490e0j.htm
- Dew Point vs Humidity: https://www.weather.gov/arx/why_dewpoint_vs_humidity
- A Brief Guide to Mold, Moisture and Your Home: https://www.epa.gov/mold/brief-guide-mold-moisture-and-your-home
- 当サイトで提供する暑さ指数（WBGT）について: https://www.wbgt.env.go.jp/wbgt_detail.php
- 大阪（大阪府）2024年8月31日（1時間ごとの値）: https://www.data.jma.go.jp/stats/etrn/view/hourly_s1.php?block_no=47772&day=31&month=08&prec_no=62&view=p1&year=2024
