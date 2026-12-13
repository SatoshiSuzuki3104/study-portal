# WX.06 — main 登録済み教材の受入照合（2026-12-08、最新記録）

基準コミット `7c2ae9b022552c39ec8f60910d53958835d0ba44`。対象は WX.06 のみ。本文 revision 2 と status（作成中）を保全し、今回の監査資料を本ファイルに統合する。既存の図版を再作成・上書きする必要はない。

- 観測マスタ・台帳・本文・status の正式名称「最低気温平年差」、単位℃、IDの一致を確認。
- 本文 text/key 合計13,347 Unicodeコードポイント（導入・クイズ・数式・図版説明を除く）。4タブ各5章、計20章、数式8、確認問題25、参考資料13。未定義の章出典IDなし。
- article.figures の20点すべてが本文から参照され、同一コミットのGitツリー内に実在することを確認。実画像の再レンダリングは未実施。
- 本文と status の revision、名称、単位、状態が一致。過去の自己審査90点は独立再採点ではない。
- extra510.py の定義：同一ERA5格子・同月同日の1991–2020年の日最低平均との差（DERIVED、観測所実測ではない）。Asia/Tokyo、models=era5、通常日30標本、2月29日8標本、全標本と当日値が非欠測の場合に出力、差を小数第3位に丸める。取得終端はJST日付の7日前。

## E03 の再計算用データ（気象庁大阪観測点47772）

2024年8月1〜8日の観測値・1991〜2020年日別平年値。すべて℃。気象庁観測所系列であって、PortalのERA5系列の検証値ではない。

|日付|日最低観測値|日最低平年値|平年差|
|---|---:|---:|---:|
|2024-08-01|27.0|26.1|+0.9|
|2024-08-02|28.5|26.2|+2.3|
|2024-08-03|28.5|26.2|+2.3|
|2024-08-04|29.0|26.2|+2.8|
|2024-08-05|28.7|26.2|+2.5|
|2024-08-06|25.6|26.2|−0.6|
|2024-08-07|26.3|26.2|+0.1|
|2024-08-08|25.3|26.2|−0.9|

合計+9.4℃、平均+1.175℃（1桁表示+1.2℃）、正6日、負2日、日最低25℃以上8日。既存教材の記載と一致。

- 観測値：https://www.data.jma.go.jp/stats/etrn/view/daily_s1.php?prec_no=62&block_no=47772&year=2024&month=8&day=&view=
- 平年値：https://www.data.jma.go.jp/stats/etrn/view/nml_sfc_d.php?block_no=47772&day=21&month=08&prec_no=62&view=p1&year=2024
- 取得仕様：https://open-meteo.com/en/docs/historical-weather-api

## 未検証事項

現行契約検証器のローカル再実行、MathJax・図版の実ブラウザ描画、Pages/PWA/iPad表示、本番DB・実API通信・格子・実際のERA5保存値、独立科学査読は未実施。旧記録のスナップショット試験と今回のmain照合を区別する。状態「作成中」は維持する。本文や図の改訂は行わず、他ID・共通ファイル・収集基盤は変更しない。

以下は以前の検証履歴（当時の記録を保全）。

---

# WX.06 revision 2 — 2026-12-08 再審査（最新記録を優先）

## 今回の実施と判定
- 公開 main の個別本文とstatusをWeb表示で確認。既存記事は2026-12-07更新のrevision 1、正式名称・単位・statusは「最低気温平年差」「℃」「作成中」。今回の前段のローカル候補とは別本文（公開版のタイトル・導入・章構成が異なる）。公開版導入の2例と取得元・基準の概念を改訂本文に継承。旧版全文のバイト照合、全図・全参考文献の完全差分は未実施。最新HEADのSHA、公開時点後の並行改訂は確認不能。適用直前の完全差分確認が必須。
- 公開CHANGELOGのVer.5.2.8個別制作基盤を確認。公開JSのページも確認したが、意味色の実装及び本番配信の動作は確認できない。現行マスタと台帳のGitHubページは存在するが全ファイル取得不能。添付snapshotで構造試験を行った。
- 公開取得コード extra510.py の daily、climate_rows、climate を確認。定義、モデル、日界、標本、欠測、丸め、格子照合、7日遅れ取得を本文に追記。コード上の仕様と実行結果を区別。Portalの実際の応答格子及びERA5原データは未取得。
- 検証器は無改変。旧版の図を上書きしないよう新図のファイル名に r2- を付加。SVGのバイト内容は前段の試験と同一。対象IDの25ファイルだけを収録。公開のrevision 1に対しrevision 2を採用、statusは本文・statusとも作成中。
- **制作ゲート：構造 PASS、編集機械 PASS、編集自己審査 90/100（暫定）、独立ローカル表示 PASS。本番表示・実データ・統合承認は未クリア。条件付き候補であり、本番検証済みとは称さない。**

## 公開ソースの確認箇所
|対象|確認内容|URL|
|---|---|---|
|旧本文|revision 1、作成中、正式名称・単位・定義・導入|https://github.com/SatoshiSuzuki3104/study-portal/blob/main/assets/world-encyclopedia/items/WX.06.json|
|旧status|revision 1、作成中|https://github.com/SatoshiSuzuki3104/study-portal/blob/main/assets/world-encyclopedia/status/WX.06.json|
|基盤|Ver.5.2.8の個別ファイル導入及び検証制限|https://github.com/SatoshiSuzuki3104/study-portal/blob/main/CHANGELOG.md|
|取得|daily、climate_rows、climate の検査・差の計算・取得期間|https://github.com/SatoshiSuzuki3104/study-portal/blob/main/world_backend/extra510.py|
|基盤JS|ソースページ確認、完全ソース保存・起動は未実施|https://github.com/SatoshiSuzuki3104/study-portal/blob/main/world-encyclopedia.js|

確認日2026-12-08。直接Git取得、API接続はDNS失敗。Web取得経由の履歴API及びPagesトップもアクセス不可。コードに基づく仕様照合は実通信・実測の確認ではない。

## ローカル数値境界試験
独立した短い参照計算で、通常日30件で+2.333℃（基準20件7℃・10件9℃・当日10℃）、うるう日8件で−3℃、29件で出力なし、基準欠測で出力なし、当日欠測で出力なし、7日前の日付計算の6条件を確認。すべて説明・検証用の仮想値で、公開アダプターそのものを起動した試験ではない。実データ再現は次の手順：現行コードの要求座標・モデル・JSTで1991–2020年を3区間と対象日の期間として取得し、応答緯度経度・日付・単位・欠測・ハッシュを記録。対象日と同月同日の30件（2/29は8件）を抽出し、日最低の算術平均を計算、当日日最低との差を小数第3位に丸める。保存済み actual_c、baseline_mean_c、sample_years、格子、取得時点、偏差と照合する。欠測時は生成しない。利用許諾・取得頻度を確認してから読み取りprobe、承認後のみcollect。本パックは取得コードを変更しないため、百科事典の更新自体にprobe/collectは不要。

## ローカルブラウザー試験
Playwright + Chromium（システム実行ファイル）、全20章・全図版を独立プレビューへ安全にテキストとして組込み、SVGはdata URI、数式はインストール済みMathJax tex-svg.jsを注入。直接ファイルURLへのナビゲーションは環境で遮断されたため set_content を使用。本番PortalのJS/CSSではなく、制作契約の表示要件を模した独立ページである。

|幅|ライト|ダーク|
|---|---|---|
|360px|PASS|PASS|
|390px|PASS|PASS|
|1280px|PASS|PASS|

各条件：Wikipedia導入、4タブとキーボードEnterによる切替、20章、20 SVG読込、8数式のMathJax組版（エラー要素0）、5種23タグ、25問と解答開閉、水平はみ出しなし、JS実行時エラー0。390pxライト・ダークのスクリーンショットを採取し、ダークの図・本文表示を目視確認。旧図20点のCairoSVG試験も維持。実Portalの意味色・現在値・学習状態・キャッシュ・オフライン・他機能は未試験。独立プレビューと画像は個別ZIPに同梱しない。

## 再評価（自己審査、独立審査なし）
|軸|旧|新|具体的改善と残存限界|
|---|---:|---:|---|
|科学|18|19|公開コードと基準・欠測・日界・丸めを照合。実系列未検証。|
|文章|18|18|旧導入の例を継承、説明を追加。第三者校閲なし。|
|専門|13|13|実装と気候統計を具体化。|
|視覚|12|14|独立Chromium 6条件、8数式・20図・キーボードを確認。本番未試験。|
|実務|9|9|検査項目と遅延の判断を具体化。|
|データ|7|8|取得コードの照合と独立境界試験、JMA実測再現を維持。ERA5未取得。|
|問題|5|5|25問の数と解答保持。|
|出典|4|4|公開取得コードを追加。原典全文・独立監査未完。|
|合計|86|90|編集自己審査の閾値を満たすが、独立審査や完成認定ではない。|

## 最新の機械検査結果
`python validate.py --snapshot --pack <revision2 unpacked>`
```json
{
  "result": "PASS",
  "basis": "bundled snapshot; latest not verified",
  "items": [
    {
      "id": "WX.06",
      "revision": 2,
      "status": "作成中",
      "characters_text_key": 13347,
      "math_blocks": 8,
      "figures": 20,
      "quizzes": 25,
      "references": 13
    }
  ],
  "limitations": "Structural checks only; not scientific, source or rendering verification. Snapshot mode does not verify current revision or compatibility."
}
```
`python editorial_validate.py --snapshot --pack <revision2 unpacked>`
```json
{
  "structural": "PASS",
  "editorial_mechanical": "PASS",
  "basis": "snapshot; live revision unverified",
  "items": [
    {
      "id": "WX.06",
      "tier": "important",
      "result": "PASS",
      "characters": {
        "basic": 3128,
        "theory": 4015,
        "evaluation": 3440,
        "practice": 2687
      },
      "total": 13270,
      "minimum_total": 8000,
      "standard_target": 12000,
      "target_is_advisory": true,
      "tag_counts": {
        "【最重要】": 2,
        "【原理】": 5,
        "【実務】": 5,
        "【注意】": 6,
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

# 以下は前段のローカルrevision 1候補の履歴（現行判定ではない）

# WX.06 制作・検証記録 v3.1

## 基準と判定
- 正式ID WX.06／最低気温平年差／℃、DERIVED、era5_climate510。台帳上の定義：同一ERA5格子・同月同日の1991–2020年日最低平均からの偏差。adapter_unverified、地点geometry未確定。
- 基準 commit `3febbd3f1ddc66e522839da1e73ac5796b43b8de`（5.2.7のsnapshot、基盤5.2.8想定）。2026-12-08に公開GitHubトップページを確認したが、最新マスタ・対象本文/status・revisionおよびレンダラーの実ソースとの照合は完了していない。
- snapshot manifest は未作成・file:null、旧本文なしのため暫定 revision=1。現行不存在の証明ではない。最新に既存本文があれば維持・改善し、現行最大+1へ改訂して再検証する。
- 重要項目。条件付き適用候補、status=作成中。構造・編集機械検査はPASS、編集自己審査は暫定、統合と実画面は未実施。既存完成品への無条件上書き不可。

## 編集メモ
中心命題：最低気温平年差は、対応する気候基準からの極小値の偏りであり、絶対温度・安全性・現象の原因とは別である。
素朴な誤解：正偏差は暑く安全、負偏差は涼しい。仮想の冬−2℃／偏差+4℃と夏27℃／偏差+1℃で反証。大阪2024年8月8日の負偏差−0.9℃・最低25.3℃でも検証。
因果連鎖：放射・蓄熱・移流・乱流→日内気温→日最低→基準年の最低の平均→差→分布・絶対値・時系列→設備判断。
役割：WX.01最高値、WX.02最低値、WX.03平均、WX.04時別、WX.05最高偏差、WX.06最低偏差、WX.07日較差。WX.08湿度、WX.10露点、WX.29雲量は原因・結露検討の補助。系列一致は保証しない。
読後にできること：①定義と基準の照合・符号の説明、②計算の順序と欠測・誤差の検査、③偏差と絶対値を分け設備判断に必要なデータを選択。
派生指標だが放射・統計・再解析・設備判断を横断するので標準12,000字を目標に採用。20,000字は必須条件ではない。

## 編集機械検査
```json
{
  "structural": "PASS",
  "editorial_mechanical": "PASS",
  "basis": "snapshot; live revision unverified",
  "items": [
    {
      "id": "WX.06",
      "tier": "important",
      "result": "PASS",
      "characters": {
        "basic": 2937,
        "theory": 3507,
        "evaluation": 2964,
        "practice": 2687
      },
      "total": 12095,
      "minimum_total": 8000,
      "standard_target": 12000,
      "target_is_advisory": true,
      "tag_counts": {
        "【最重要】": 2,
        "【原理】": 5,
        "【実務】": 5,
        "【注意】": 6,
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

固定20章、P05は独自作問25問（基礎・原理・計算読解・実務・考察各5）。問い01〜10はB01、B02、B03、B04、B05、T01、T04、E01、E04、E05に配置、直後に回答。T05に独立計算5例、P02に独立事例5件。計算再検算：T05例01 +4、例02 8対10、例03 540/27=20・偏差+3、例04 −2、例05 1500 W×6 h=9 kWh熱量。Q11–15：+3、+2.5、−3、2.0、+2.8/−0.9/3.7。うるう年8件。数学ブロック8点（LaTeX構文・禁止命令検査のみ）。

## 図版台帳
全20点、自作静的SVG、模式図と観測データグラフを区別。外部図版転載なし。すべて360/390px幅でCairoSVG変換成功、360px画像一覧を目視確認して日本語フォント指定や軸端の位置を改善。実ブラウザー／端末での可読性、暗色テーマの表示は未実施。装置実物写真は本指標の必須説明対象ではなく、測定器は気象庁公式ページ（JOBS）へのリンクと概念断面で代替。写真の個別ライセンス確認・取得は未実施。

|図ID|章|種類|解決する問い・タイトル|根拠|
|---|---|---|---|---|
|absolute|B01|比較|偏差の大小 ≠ 絶対温度|本文B01の仮想例|
|sign|B02|数直線|基準からの符号付き距離|本文B02の定義|
|valley|B03|空間断面|谷底に冷気がたまる夜|NOAA/NWS FROST・本文B03|
|timing|B03|時系列|最低時刻は固定ではない|本文B03|
|baseline|B04|比較|基準更新で偏差が変わる|気象庁 JUPDATE・本文の仮定|
|series|B05|体系図|気温6指標の概念地図|04_SERIES_MAP.md・本文B05|
|radiation|T01|空間断面|夜の長波放射と地中熱|FROST・本文T01の熱収支|
|profiles|T01|鉛直プロファイル|逆転層と混合の温度分布|FROST・本文T01|
|order|T02|時系列|最小と平均の順序|本文T02・T05例02|
|leap|T02|暦の分布|2月29日の標本年|暦計算・本文T02|
|sensor|T03|装置断面|通風筒と温度計の断面|気象庁 JOBS|
|grid|T03|データ空間|観測点と格子の違い|ECMWF ERA・Open-Meteo OM|
|sampling|T04|時系列|標本が谷を見落とす|本文T04|
|error|T04|比較|固定誤差と時変誤差|本文T02・T04|
|range|T05|比較|最高・最低偏差と日較差|本文T05例04|
|dayboundary|E01|時間軸|UTCとJSTの日界|OM timezone・本文E01|
|distribution|E02|分布グラフ|同じ+2℃、異なる珍しさ|本文E02|
|osaka|E03|実データ時系列|大阪 2024年8月1〜8日|気象庁 JDATA・JNMDATA（2026-12-08確認）|
|osaka-delta|E03|実データ棒グラフ|同じ8日の最低気温平年差|気象庁 JDATA・JNMDATAから独自計算|
|condensation|P02|設備断面|制御盤表面と露点|本文P02事例03|

各図の仮定・出典・読み方はJSON article.figuresのcaption/sourceに記録。種類は時系列・比較・数直線・空間断面・体系図・鉛直プロファイル・暦・装置・格子・分布・実測棒グラフ。箱矢印テンプレートの反復なし。図版ハッシュ重複なし。

## 出典・主張対応
2026-12-08に公開Webページ、公式検索結果の本文抜粋・表を確認。全文確認と独立論文レビューは未実施。出典は各章refsで対応させる。Wikipediaは上位概念のみ、独自説明、引用・翻訳・転載なし。

|ID|確認箇所・支持する内容|URL|
|---|---|---|
|OM|Data sources, daily variables, timezone|https://open-meteo.com/en/docs/historical-weather-api|
|ERA|2 metre temperature・時別解析から極値・格子|https://confluence.ecmwf.int/pages/viewpage.action?navigatingVersions=true&pageId=298952158|
|JNORMAL|平年値と階級区分・日別統計|https://www.jma.go.jp/jma/kishou/know/stats/dounyu_5.html|
|WMO|Climatological standard normals|https://community.wmo.int/site/knowledge-hub/programmes-and-initiatives/climate-services/wmo-climatological-normals|
|JUPDATE|2021年5月19日使用開始|https://www.jma.go.jp/jma/press/2103/24a/210324_heinenchi.html|
|TERMS|冬日・熱帯夜・気温|https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html|
|JOBS|通風筒・地上気象観測|https://www.jma.go.jp/jma/kishou/know/chijyou/surf.html|
|FROST|放射冷却・測定高さ|https://www.weather.gov/abr/frost_fall2012|
|URBAN|夜間都市高温・蓄熱|https://www.epa.gov/heatislands/learn-about-heat-island-effects|
|CLIMATE|日最低気温の長期統計と熱帯夜の便宜的扱い|https://www.data.jma.go.jp/cpdinfo/ccj/2025/html_honpen/cc2025_honpen_4.html|
|JDATA|1〜8日・最低気温列|https://www.data.jma.go.jp/stats/etrn/view/daily_s1.php?prec_no=62&block_no=47772&year=2024&month=8&day=&view=|
|JNMDATA|1〜8日・最低気温列・統計期間1991〜2020|https://www.data.jma.go.jp/stats/etrn/view/nml_sfc_d.php?prec_no=62&block_no=47772&year=&month=8&day=&view=|

E03再現：気象庁JDATA/JNMDATAの大阪（47772、62）2024/8/1〜8の日最低列と平年最低列を日付で対応、観測値・公表日別平年値の組。単位℃。8件、欠測なし、日最低偏差 [0.9,2.3,2.3,2.8,2.5,-0.6,0.1,-0.9]、合計9.4、平均1.175、小数第1位+1.2。正6・負2、絶対最低25℃以上8件。仮想例とは区別。ERA5の実取得データ・実アダプターの設定は未取得なので、この実測分析はPortalの値の検証ではない。日別平年値の平滑化・基準期間・日界・欠測の比較条件を明記。

## 構造検査
`python validate.py --snapshot --pack /mnt/data/wx06_pack`

```json
{
  "result": "PASS",
  "basis": "bundled snapshot; latest not verified",
  "items": [
    {
      "id": "WX.06",
      "revision": 1,
      "status": "作成中",
      "characters_text_key": 12167,
      "math_blocks": 8,
      "figures": 20,
      "quizzes": 25,
      "references": 12
    }
  ],
  "limitations": "Structural checks only; not scientific, source or rendering verification. Snapshot mode does not verify current revision or compatibility."
}
```
`python editorial_validate.py --snapshot --pack /mnt/data/wx06_pack`（上掲結果）。どちらも添付契約の検証器を無改変で実行。snapshotハッシュ照合、マスタ・スキーマ・図参照・安全なSVG・対象限定・revision・status・章・タグ・字数・問題数を検査。数式組版、科学的正確性、文章品質を保証するものではない。

## 編集自己審査（暫定、独立審査なし）
|軸|得点|根拠と残る限界|
|---|---:|---|
|科学|18/20|定義、日界、日最低と夜間、標本化、誤差を区別。実アダプター未照合。|
|文章|18/20|冬と夏の反例から中心命題を展開。第三者読者による評価なし。|
|専門|13/15|放射・統計順序・共分散・標準化・設備熱負荷。詳細な大気モデルの方程式は範囲外。|
|視覚|12/15|20点、4種以上、日本語フォントの改善、360/390pxレンダー成功。実ブラウザー未確認。|
|実務|9/10|5ケース、現地条件と設計値の区別。案件仕様書は個別に確認。|
|データ|7/10|大阪観測8日の再現と図。ERA5原系列再現・Portal本番値未取得。|
|問題|5/5|全25問、計算検算、本文参照、独自作問。|
|出典|4/5|公式資料12件、資料箇所記録。全資料の網羅的な全文校閲は未実施。|
|合計|86/100|90点基準未達。機械検査合格と完成判定は分離。|

改善：符号と絶対温度の混同を解く実測反例を収録、標本最小・平均順序を数式化、図の日本語レンダー修正、Q11–15計算再検算。今後必要な確認はERA5実データの取得・再計算、対象最新revision・基盤実ソース、実画面試験と独立レビュー。法令・設計規格の具体的条文や過去問番号は未照合のため断定・引用なし。現場判断は承認済み仕様・手順に従う。

## 実画面・統合試験
Wikipedia位置、4タブ、意味色5種、数式組版、図のアプリ表示、スマホ/PC、暗色、現在値、学習状態、他機能、キャッシュ、オフライン、統合承認：全て未実施。SVG単体の画像変換は別検査として実施。GitHubへのコミット・公開は行っていない。作成中の候補であり、既存完成品を置換しない。

---

# WX.06 最低気温平年差 r3 検証

基準main 4d43303e47180b4e1800b6ca6fb216a80740d5a9。単位 ℃、revision 2→3、status 作成中。

| 段階 | 字数（数式・問題含む場合あり） | 図 | 問題 | 数式 |
|---|---:|---:|---:|---:|
| L1 | 175 | 1 | — | — |
| L2 | 923 | 3 | — | — |
| L3 | 4433 | 7 | 5 | 5 |
| L4 | 16737 | 20 | 25 | 8 |

4タブ20章を保持。章・ブロック・図ID・出典参照、本文/statusの整合、段階字数、原本とreferencesの完全一致を検査。基準mainで全図版パスの実在確認済み。既存出典の気象庁原典ページを2026-12-08に再取得し一部数値を照合。全数値・出典・図の権利の独立再監査は未完。現行台帳の系列とアダプタを確認し、実測とモデル・派生値を区別。現在保存値の真正性は保証しない。既存図版を利用、新規素材なし。

品質90点以上・完成認定は保留（原典・図版・実画面の独立監査未完）。ローカルvalidate.py・Node・Playwright未実行（GitHub直接clone不可）。CIはPRで別途確認。PC/iPad/スマホ実機・テーマ・Pages未確認。

変更：items/WX.06.json、status/WX.06.json、notes/WX.06/CHANGELOG.md、notes/WX.06/VALIDATION.mdのみ。

出典：
- Historical Weather API: https://open-meteo.com/en/docs/historical-weather-api
- ERA5: data documentation: https://confluence.ecmwf.int/pages/viewpage.action?navigatingVersions=true&pageId=298952158
- 第5章 平年値: https://www.jma.go.jp/jma/kishou/know/stats/dounyu_5.html
- WMO Climatological Normals: https://community.wmo.int/site/knowledge-hub/programmes-and-initiatives/climate-services/wmo-climatological-normals
- 平年値の更新について: https://www.jma.go.jp/jma/press/2103/24a/210324_heinenchi.html
- 気温、湿度（予報用語）: https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html
- 地上気象観測: https://www.jma.go.jp/jma/kishou/know/chijyou/surf.html
- How does Frost Form with Low Temps Warmer than 32F?: https://www.weather.gov/abr/frost_fall2012
- Learn About Heat Island Effects: https://www.epa.gov/heatislands/learn-about-heat-island-effects
- 日本の気候変動2025 第4章: https://www.data.jma.go.jp/cpdinfo/ccj/2025/html_honpen/cc2025_honpen_4.html
- 大阪 2024年8月 日ごとの値: https://www.data.jma.go.jp/stats/etrn/view/daily_s1.php?prec_no=62&block_no=47772&year=2024&month=8&day=&view=
- 大阪 8月 平年値（日ごとの値）: https://www.data.jma.go.jp/stats/etrn/view/nml_sfc_d.php?prec_no=62&block_no=47772&year=&month=8&day=&view=
- extra510.py（公開 main：ERA5 気候統計アダプター）: https://github.com/SatoshiSuzuki3104/study-portal/blob/main/world_backend/extra510.py
