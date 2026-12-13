# WX.09 絶対湿度 — Ver.3.1 制作・検証記録（初版履歴＋再審査）

**最新判定：教材制作完了（作成済み）。以下の第3回検証までの記録は旧契約下の履歴。末尾の完成判定を優先する。**

## 基準と判定
- 正式ID WX.09、名称 絶対湿度、単位 g/m³、分類 WX。標準図版区分。
- 基準commit `3febbd3f1ddc66e522839da1e73ac5796b43b8de`、基準版5.2.7、想定基盤5.2.8、データ契約1。両検証器によるsnapshotハッシュ照合PASS。
- 基準manifestは未作成、file=null。暫定revision 1。GitHubリポジトリのトップページは確認したが現行の対象個別本文/statusのraw取得は失敗。最新マスタ・旧本文・revision・基盤の実適用は未照合。不在と断定しない。既存記事がある場合は上書き不可、統合時に現行最大+1を採用して再検証。
- 台帳の経路は om_extra_surface / FCST / absolute humidity from T and dew point、parser_version 5.0.6-extra1。台帳のformula・inputs欄は空、地点と解像度未確定。本稿の式を稼働コードの式として認定しない。取得・保存・表示は未確認。
- 構造PASS／編集機械PASS／編集自己審査（下記）／実画面未実施／統合未承認。status「作成中」。条件付き適用候補であって完成済み・本番確認済みではない。

## 編集メモ
中心命題：絶対湿度は現状態の体積当たりの水蒸気質量であり、相平衡・輸送・体積変化を区別することで観測値を物質収支と設備の判断に結び付けられる。誤解：相対湿度の高低が水蒸気質量の高低を決める、絶対湿度が保存量である、暖房が水を除去する。導入：大阪の同一日で朝より昼のRHは低いが水蒸気密度は大きい。因果連鎖：水蒸気の分圧と温度→密度→時系列と誤差→露点・混合比→除湿・結露・監視。読了後：①指標の分母を選ぶ、②温度と露点・蒸気圧から計算する、③換気・設備・データの判断条件を説明する。
テーマは空調、気象、計測を横断する標準記事。12,000字目標（20,000字以上の推奨広範記事とは別扱い）。文字数は下記機械集計、最低8,000字を超過。

|近接ID|役割|
|---|---|
|WX.04|現在の気温、時系列|
|WX.08|飽和に対する百分率|
|WX.09|水蒸気の質量密度（本稿）|
|WX.10|飽和に達する露点温度|
|WX.11|水蒸気の分圧|
|WX.12|混合比換算で使用する全圧|

## 原典対応とデータ
参照日2026-12-08。各URLと資料箇所は本文referencesに記録し、各章refsで追跡可能。日本語・英語Wikipediaの湿度記事の該当節を入口とし、独自説明。逐語引用、翻訳、公式図の転載なし。
|主張|参照ID・箇所|
|---|---|
|理想気体による密度|GAS §9.3 Gas Density and Molar Mass、VAI 式3|
|混合比と絶対湿度|VAI 式2,3、VAP 各湿度量|
|飽和圧と露点|NPL 式2、VAI 式5–9、JMA 湿度・露点用語、NWS dew point|
|気象観測と静電容量|OBS 地上観測、AIR 通風・静電容量、CAP How it works|
|モデルの入力候補|OM Hourly Parameter Definition、temperature_2m/dew_point_2m、モデル説明|
|大阪の観測値|DATA 2025年8月1日大阪、1～24時の気温・蒸気圧・湿度・風向|
|建物の湿気管理|EPA 資料案内ページ（詳細PDFの全面照合は未実施）、P章は物質収支に基づく独自ケース|
実測事例：気象庁の公開24行から気温と蒸気圧を転記、各時刻の密度=216.7e/(273.15+t)をPython計算。対象列に欠測なし。6時20.54、13時21.75、平均20.31、最小17.90、最大21.75 g/m³。原典値と丸め前計算から再現。気象庁実測由来の算出値で、Portal FCSTと別系列。1日の観測で気候平年値・一般的な日変化を推定しない。
写真・公式図：Vaisala HUMICAP Technologyの公式構造図を確認、転載ライセンス未確認のためリンクのみ。自作概念断面で代替し写真取得済とはしない。過去問の年度・番号および法定基準値は未照合のため収録せず、適用範囲は施設ごとに確認が必要。鏡面露点計、乾湿計、潜熱、熱・物質収支の追加説明は標準原理による独自説明であり、個別機種・規格の保証ではない。

## 図版の審査
全点自作、実物写真ではない。SVGは外部読込なし・文字をパス化、散布図は安全なPNGへ変換。数値は仮定または明示したJMAデータ。4種以上（比較、体系、断面、装置構造、計算グラフ、実測分析、信号図）。360px幅相当へ静的レンダリングし全17点のコンタクトシートを目視。概略判読可能、スマホ実機・390px幅・アプリ内の実表示は未試験。小さな注記は拡大が望ましい。鏡面図のラベルと光線が一部重なるため将来改良対象。

|図ID|章|解決する問い・仮定・根拠（本文図注と対応）|
|---|---|---|
|winter_summer|B01|仮想条件。液水飽和近似で算出。相対湿度の順位とは逆。 自作計算図／NPL・Vaisala式|
|denominators|B02|左の箱は湿り空気の体積。右の3式は異なる分母。点数は分子数の定量表現ではない。 自作模式図／Vaisala・本文定義|
|expansion|B03|仮想断面。点数を同じにし、膨張時の密度低下を表す。容器の面積は体積の概念表現。 自作模式図／理想気体式|
|window|B03|室内25℃・露点18℃、表面15℃の仮想断面。青点は液滴。実際の凝結速度は熱・物質移動条件による。 自作模式図／EPA・本文|
|map|B05|矢印は概念上の変換関係であり、Portalの実配線ではない。気温・蒸気圧から密度、気圧を足すと混合比。 自作体系図／snapshotマスタ・Vaisala|
|saturation_pressure|T01|液水面のMagnus近似、0～40℃。曲線は計算値で実測ではない。 自作計算図／NPL|
|density_curves|T02|同じ温度の縦断面では相対湿度に比例し、一定RHの曲線に沿うと増加する。液水面近似。 自作計算図／NPL・Vaisala|
|capacitor|T03|メーカーの技術原理に基づく独自断面。寸法・材料は特定製品の設計値ではない。 自作模式図／Vaisala HUMICAP技術（公式構造図リンクあり）|
|mirror|T03|模式断面。光学検出と温度制御によって露点を求める。実機の信号処理や鏡面材料は省略。 自作模式図／湿度計測の一般原理|
|sensitivity|T04|仮想基準30℃・露点20℃。他入力固定。変化は非線形式で算出。 自作計算図／T04|
|pressure_ratio|T05|気温25℃・水蒸気圧15 hPaを固定。密度は一定だが混合比は変わる。 自作計算図／Vaisala式|
|limit|E02|仮想10 g/m³の水平線と液水面飽和曲線を比較。過飽和や氷面の条件は別。 自作計算図／NPL・Vaisala|
|osaka|E03|気象庁の24正時の相対湿度（上）と気温・蒸気圧から算出した密度（下）。別軸。Portal予報ではない。 自作グラフ／気象庁2025-08-01大阪|
|osaka_scatter|E04|実測24点。色は時刻。相関は原因を示さない。 自作グラフ／気象庁2025-08-01大阪|
|coil|P01|仮想装置断面。水蒸気は冷却コイルで凝結し、ドレンとして除かれる。実機ではバイパス・再蒸発等を考慮。 自作模式図／EPA・熱物質収支|
|pipe|P02|概念断面、縮尺なし。外表面の温度を露点と比較する。支持金物等の熱橋は別途検討。 自作模式図／EPA・本文|
|bms|P03|概念信号図。具体的な回路・通信仕様は設備設計に従う。 自作信号図／本文|

## 編集自己審査（独立した第三者審査なし）
科学18/20：式の単位・分母・相を再点検。高圧非理想性は定量化せず。文章17/20：実測の逆転を中心に構成、説明の配分は標準目標達成。専門13/15：導出・感度・不確かさ・計測原理を含むが精密計量規格と実機回路の照合なし。視覚12/15：17点の静的レンダリング確認、鏡面図にラベル重なり、スマホ実機未確認、写真なし。実務9/10：公共施設5ケース、個別施設仕様未照合。データ9/10：大阪24正時の再計算あり、長期分布・モデル系列未取得。問題5/5：独自25問、計算問題の式と値を確認。出典4/5：12件とWikipediaの参照、機器・規格の全面照合未実施。合計87/100（自己評価、目標90未達）。編集上の改善点は図版ラベルと精密計測・長期評価・原典の深化。作成中として提出。

## 実画面・統合
Wikipedia位置、4タブ切替、意味色5種、数式のMathJax表示、アプリ内図版、ライト/ダーク、スマホ、キーボード、動的現在値、学習状態、他機能、キャッシュ・オフライン：すべて未実施。色タグの記述のみ機械検査合格。公開・コミットなし。共有manifest・JS・SW・HTML・SQL・Actionsなし。

## 機械検査
```
python validate.py --snapshot --pack /tmp/wx09pack
{
  "result": "PASS",
  "basis": "bundled snapshot; latest not verified",
  "items": [
    {
      "id": "WX.09",
      "revision": 1,
      "status": "作成中",
      "characters_text_key": 12961,
      "math_blocks": 10,
      "figures": 17,
      "quizzes": 25,
      "references": 12
    }
  ],
  "limitations": "Structural checks only; not scientific, source or rendering verification. Snapshot mode does not verify current revision or compatibility."
}
```
```
python editorial_validate.py --snapshot --pack /tmp/wx09pack
{
  "structural": "PASS",
  "editorial_mechanical": "PASS",
  "basis": "snapshot; live revision unverified",
  "items": [
    {
      "id": "WX.09",
      "tier": "standard",
      "result": "PASS",
      "characters": {
        "basic": 2910,
        "theory": 4071,
        "evaluation": 3153,
        "practice": 2733
      },
      "total": 12867,
      "minimum_total": 8000,
      "standard_target": 12000,
      "target_is_advisory": true,
      "tag_counts": {
        "【最重要】": 3,
        "【原理】": 6,
        "【実務】": 5,
        "【注意】": 6,
        "【発見】": 5
      },
      "quizzes": 25,
      "figures": 17,
      "issues": []
    }
  ],
  "limitations": "No scientific, originality, evidence, human review or live rendering certification."
}
```

問い01 B01、02 B02、03 B03、04 B05、05 T01、06 T03、07 T04、08 E02、09 E04、10 P01（各章で回答）。T05計算例5件、P02実務事例5件、P05独自25問（基礎・原理・計算読解・実務・考察各5問）。計算例・問題は式と入力条件を照合、四則演算を再確認。


## 再審査（2026-12-08、同一暫定revision 1の未公開原稿修正）

### 改訂と再評価
- T03・T04にNISTのHHG校正方法、露点校正の拡張不確かさと入力誤差合成の定量例を追加。NIST Hygrometers、校正方法・Uncertainties of calibrations表（2022-11-28更新、2026-12-08閲覧）。0<Td<85℃の拡張不確かさ0.04℃を確認。校正値の現場精度への流用は禁止。仮定例の標準不確かさ1.24%は独立入力のみを合成。高圧非理想性の定量モデルは対象外。
- E03の気象庁2025-08-01大阪の全24行の掲載値を再照合し、表内密度24値を丸め前から独立再計算、一致。平均20.31093、母標準偏差1.13305、中央値20.69348 g/m³、相対湿度とのPearson相関0.25286、18→19時差−2.85396 g/m³。追加した統計は同一日内の記述のみ。長期・冬季データは取得未成功、平年値としない。
- mirror.svgを再制作し光線と文字を分離。360px/390pxで全17点をブラウザ描画して目視。修正図は①光源、②受光、③温度制御、④露点出力の順に読み取れる。現物写真ではなく縮尺なしの独自模式図。その他の図の小さな目盛は拡大推奨。
- 新規原典NISTの主張対応：T03＝既知湿度の空気を用いる校正と基準温度比較、T04＝露点の拡張不確かさ表。原典13件、Wikipedia別。その他の原典・図の条件は初版記録を継承。

|自己審査軸|初版|再審査|理由・残課題|
|---|---:|---:|---|
|科学|18|19|全24行と計算の再照合、誤差合成例を明示し実測と仮定を分離。高圧非理想性の定量化なし。|
|文章|17|17|中心命題と20章・10の問いを維持。外部読者の理解度は未評価。|
|専門|13|14|国家計量機関の校正法・拡張不確かさ、現場への適用限界を追加。個別計器回路・規格は未照合。|
|視覚|12|13|露点計の重なり解消、全17点を360/390pxで確認。実物写真なし、実機確認未実施。|
|実務|9|9|施設の5事例、校正点の考慮を追加。個別施設仕様未確認。|
|データ|9|9|分布・相関を追加。長期系列未確認のため据え置き。|
|問題|5|5|25問維持、旧審査の範囲。|
|出典|4|4|NIST追加、他の機器・規格の全面照合は未実施。|
|合計|87|90|自己審査の必要条件を充足。第三者評価ではない。|

### 独立したローカル表示プレビュー
実際の更新JSONと全図を使用し、契約の編集見本に準じた一時プレビューをChromiumで実行。ファイルURLが環境で遮断されたため生成済みHTMLをset_contentで読み込み、図をdata URIで埋め込んで実施。ローカルHTMLは検査専用でZIPには入れない。数式はLaTeX原文の折返し表示のみ。MathJax実描画試験・実アプリではない。
- 360px/light: 4 tabs, 20 headings, all figures decoded, no horizontal overflow, keyboard tabs and quiz PASS
- 360px/dark: 4 tabs, 20 headings, all figures decoded, no horizontal overflow, keyboard tabs and quiz PASS
- 390px/light: 4 tabs, 20 headings, all figures decoded, no horizontal overflow, keyboard tabs and quiz PASS
- 390px/dark: 4 tabs, 20 headings, all figures decoded, no horizontal overflow, keyboard tabs and quiz PASS
- 1200px/light: 4 tabs, 20 headings, all figures decoded, no horizontal overflow, keyboard tabs and quiz PASS
- 1200px/dark: 4 tabs, 20 headings, all figures decoded, no horizontal overflow, keyboard tabs and quiz PASS
- Wikipediaの開閉・4タブ・意味色の定義と各タブのkey・全画像の復号・キーボード操作・横方向のはみ出しなしをローカルで確認。色の見本は本番適用を証明しない。
- GitHub再照合：公開リポジトリトップと world-encyclopedia.js の rich526 / mathNode526 / figure526 を閲覧。公開取得できたコードではkeyをworld526-keyで描画しており、意味色5種の契約に沿うタグ分類を確認できない。対象個別JSON・status・最新manifestの取得は再試行でも失敗。公開コード閲覧のみでは最新commitの一致や基盤5.2.8適用を保証しない。
- 本番での実画面、意味色、MathJax、現在値、学習状態、他機能、キャッシュ・オフライン、認証、実データ保存、統合承認：未実施。最新対象の有無・revisionも未確定。公開・上書きなし。契約に従いステータスは「作成中」を維持。編集評価90は全体完成判定ではない。適用前に最新版と基盤を確認し、現行記事があればマージしてrevisionを再決定すること。

### 再実行結果
```
python validate.py --snapshot --pack /tmp/wx09rev/pack
{
  "result": "PASS",
  "basis": "bundled snapshot; latest not verified",
  "items": [
    {
      "id": "WX.09",
      "revision": 1,
      "status": "作成中",
      "characters_text_key": 13960,
      "math_blocks": 10,
      "figures": 17,
      "quizzes": 25,
      "references": 13
    }
  ],
  "limitations": "Structural checks only; not scientific, source or rendering verification. Snapshot mode does not verify current revision or compatibility."
}
```
```
python editorial_validate.py --snapshot --pack /tmp/wx09rev/pack
{
  "structural": "PASS",
  "editorial_mechanical": "PASS",
  "basis": "snapshot; live revision unverified",
  "items": [
    {
      "id": "WX.09",
      "tier": "standard",
      "result": "PASS",
      "characters": {
        "basic": 2910,
        "theory": 4857,
        "evaluation": 3359,
        "practice": 2733
      },
      "total": 13859,
      "minimum_total": 8000,
      "standard_target": 12000,
      "target_is_advisory": true,
      "tag_counts": {
        "【最重要】": 3,
        "【原理】": 6,
        "【実務】": 5,
        "【注意】": 6,
        "【発見】": 5
      },
      "quizzes": 25,
      "figures": 17,
      "issues": []
    }
  ],
  "limitations": "No scientific, originality, evidence, human review or live rendering certification."
}
```

## 第3回検証（2026-12-08）

### 公開リポジトリ照合の追加結果
- https://github.com/SatoshiSuzuki3104/study-portal/blob/main/world-encyclopedia.js の公開閲覧結果は `VER=5.2.8`、同じmainを指す https://raw.githubusercontent.com/SatoshiSuzuki3104/study-portal/main/world-encyclopedia.js は `VER=5.2.6`。取得結果に版の不一致がある。5.2.8コードが公開閲覧できたことは確認したが、同一commitへの固定、実際のデプロイ版、意味色実装の完全性は確認できない。
- https://raw.githubusercontent.com/SatoshiSuzuki3104/study-portal/main/assets/world-encyclopedia/manifest.json の取得結果はversion 5.2.4、WX.09 は未作成・file null。ただし個別items/statusの取得失敗、ブランチHEADのcommit取得失敗、GitHub Pagesアクセス失敗、作業環境のgit/curl DNS失敗のため、現行に個別ファイルが存在しないことは証明されていない。暫定revision 1を維持し、最新版照合は未完了。既存記事の上書きは禁止。

### MathJax実エンジンによるローカル試験
実際のWX.09 JSONのarticle全20章を走査し、mathブロック10個および本文等のインラインLaTeX（0個）を抽出。インストール済みMathJax 3.2.1のtex-svg-full.jsをChromiumで読み込み、typesetPromise()により全10式を実描画した。独立HTMLの検証であり、Study Portal本番の描画経路・キャッシュ・CSS試験とは区別する。

|画面幅|テーマ|SVG描画|数式エラー|ページ横溢れ|数式横スクロール必要数|空SVG|
|---|---|---:|---:|---|---:|---:|
|360px|light|10/10|0|なし|0|0|
|360px|dark|10/10|0|なし|0|0|
|390px|light|10/10|0|なし|0|0|
|390px|dark|10/10|0|なし|0|0|
|1200px|light|10/10|0|なし|0|0|
|1200px|dark|10/10|0|なし|0|0|

全6条件PASS（ブラウザ例外も0）。本番MathJaxの設定、描画関数との接続は未確認。教材本文・図版・自己審査90点は変更していない。

### 残る統合受入条件
現行mainの同一commitのソース一式を入手し、カタログ・ledger・manifest・個別items/status・旧記事・資格マスタ・基盤versionを照合。revision競合があればマージのうえ現行最大+1に変更する。次にローカルの実アプリに差分を適用し、Wikipedia、4タブ、意味色5種、旧key、未知タグ、複数タグ、数式付きkey、HTMLエスケープ、図、ライト/ダーク、360/390/PC、キーボード、現在値、学習状態保存、既存機能、キャッシュ・オフラインを確認。必要な基盤修正は個別更新ZIPと分離する。公開先の同一版で動作確認し、統合承認後のみ作成済みに変更する。今回は共有ファイルの変更・公開なし。状態は作成中、条件付き候補。

### 再実行（第3回）

```json
{
  "result": "PASS",
  "basis": "bundled snapshot; latest not verified",
  "items": [
    {
      "id": "WX.09",
      "revision": 1,
      "status": "作成中",
      "characters_text_key": 13960,
      "math_blocks": 10,
      "figures": 17,
      "quizzes": 25,
      "references": 13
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
      "id": "WX.09",
      "tier": "standard",
      "result": "PASS",
      "characters": {
        "basic": 2910,
        "theory": 4857,
        "evaluation": 3359,
        "practice": 2733
      },
      "total": 13859,
      "minimum_total": 8000,
      "standard_target": 12000,
      "target_is_advisory": true,
      "tag_counts": {
        "【最重要】": 3,
        "【原理】": 6,
        "【実務】": 5,
        "【注意】": 6,
        "【発見】": 5
      },
      "quizzes": 25,
      "figures": 17,
      "issues": []
    }
  ],
  "limitations": "No scientific, originality, evidence, human review or live rendering certification."
}
```


## 最終完成判定（2026-12-08、制作契約v3.2）
ユーザーの明示指示により、教材完成をもって個別制作終了。本文13,859字、20章、図17点、25問、出典13件、編集自己審査90点（科学19、文章17、視覚13）、ローカル図版・数式試験の結果を継承。本文と図版の内容は変更せず、content_statusとstatusを作成済みに同期した。GitHub最新版照合・実アプリ統合・公開は未実施であり、制作完了の要件から除外。暫定revision 1と既存記事との競合注意は適用工程へ引き継ぐ。

### ステータス変更後の再検査
```
{
  "result": "PASS",
  "basis": "bundled snapshot; latest not verified",
  "items": [
    {
      "id": "WX.09",
      "revision": 1,
      "status": "作成済み",
      "characters_text_key": 13960,
      "math_blocks": 10,
      "figures": 17,
      "quizzes": 25,
      "references": 13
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
      "id": "WX.09",
      "tier": "standard",
      "result": "PASS",
      "characters": {
        "basic": 2910,
        "theory": 4857,
        "evaluation": 3359,
        "practice": 2733
      },
      "total": 13859,
      "minimum_total": 8000,
      "standard_target": 12000,
      "target_is_advisory": true,
      "tag_counts": {
        "【最重要】": 3,
        "【原理】": 6,
        "【実務】": 5,
        "【注意】": 6,
        "【発見】": 5
      },
      "quizzes": 25,
      "figures": 17,
      "issues": []
    }
  ],
  "limitations": "No scientific, originality, evidence, human review or live rendering certification."
}

```

---

# WX.09 絶対湿度 r2 検証

基準main 4d43303e47180b4e1800b6ca6fb216a80740d5a9。単位 g/m³、revision 1→2、status 作成済み。

| 段階 | 字数（数式・問題含む場合あり） | 図 | 問題 | 数式 |
|---|---:|---:|---:|---:|
| L1 | 169 | 1 | — | — |
| L2 | 962 | 3 | — | — |
| L3 | 4968 | 6 | 5 | 6 |
| L4 | 17402 | 17 | 25 | 10 |

4タブ20章を保持。章・ブロック・図ID・出典参照、本文/statusの整合、段階字数、原本とreferencesの完全一致を検査。基準mainで全図版パスの実在確認済み。既存出典の気象庁原典ページを2026-12-08に再取得し一部数値を照合。全数値・出典・図の権利の独立再監査は未完。現行台帳の系列とアダプタを確認し、実測とモデル・派生値を区別。現在保存値の真正性は保証しない。既存図版を利用、新規素材なし。

品質90点以上・完成認定は保留（原典・図版・実画面の独立監査未完）。ローカルvalidate.py・Node・Playwright未実行（GitHub直接clone不可）。CIはPRで別途確認。PC/iPad/スマホ実機・テーマ・Pages未確認。

変更：items/WX.09.json、status/WX.09.json、notes/WX.09/CHANGELOG.md、notes/WX.09/VALIDATION.mdのみ。

出典：
- 気温、湿度（予報用語）: https://www.jma.go.jp/jma/kishou/know/yougo_hp/kion.html
- 地上気象観測: https://www.jma.go.jp/jma/kishou/know/chijyou/surf.html
- 温度計・露点温度計: https://www.data.jma.go.jp/naha-airport/kansoku/atdt/atdt.html
- 大阪 2025年8月1日 1時間ごとの値: https://www.data.jma.go.jp/stats/etrn/view/hourly_s1.php?block_no=47772&day=01&month=8&prec_no=62&view=&year=2025
- Weather Forecast API: https://open-meteo.com/en/docs
- HMP155 Calculation formulas: https://docs.vaisala.com/r/M210912EN-J/en-US/GUID-8F8C9ECE-FFD9-4F6F-9F11-D94CF9122735
- How do I convert between dew point and relative humidity?: https://www.npl.co.uk/resources/q-a/dew-point-and-relative-humidity
- HUMICAP Technology: https://www.vaisala.com/en/vaisala-humicapr-technology
- Dew Point vs Humidity: https://www.weather.gov/arx/why_dewpoint_vs_humidity
- Moisture Control Guidance for Building Design, Construction and Maintenance: https://www.epa.gov/indoor-air-quality-iaq/moisture-control-guidance-building-design-construction-and-maintenance-0
- Chemistry 2e §9.3 Stoichiometry of Gaseous Substances: https://openstax.org/books/chemistry/pages/9-3-stoichiometry-of-gaseous-substances-mixtures-and-reactions
- The many faces of water vapor: https://www.vaisala.com/en/application-note/many-faces-of-water-vapor-relative-humidity-dewpoint-mixing-ratio
- Hygrometers: https://www.nist.gov/pml/sensor-science/thermodynamic-metrology/hygrometers
