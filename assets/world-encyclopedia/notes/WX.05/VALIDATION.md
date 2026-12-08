# WX.05 制作・検証記録（2026-12-08）

- 正式名称：最高気温平年差、℃、重要指定。基準commit 3febbd3f1ddc66e522839da1e73ac5796b43b8de、同梱snapshot。公開mainの対象本文・status（ともにrev1）、マスタ、manifest（旧WX.05未作成）、extra510.pyの該当箇所をWeb表示で照合。現行commit SHA・全ソースのローカル取得不能、現行全文との差分機械検査なし。revision 2は閲覧時の確認に基づく暫定値、再適用時に競合再確認。
- 中心命題：最高気温の差は対応する気候基準からの日中極値の偏り。冬+8℃と夏+2℃の逆転、熱収支→日極値→同暦日平均→偏差→目的に応じた判断。読後：定義を説明、比較条件を検査、実務では絶対温度と区別できる。WX.01–04は極値・平均・時系列、WX.06は最低の偏差、WX.07は日較差。本稿はWX.05の基準差に集中。
- 目標：狭い派生指標だが実務・コード・統計を含むため12,000字程度。8,000字は必須、12,000字は推奨。図・問題・数式は別集計。文字数とタグは下記機械検査。10の問いはB01–04、T01–02、T04、E01、E04、P01で同章回答。T05に5例、P02に5事例。P05は分類別25問、独自作問。実データ差分3.6+4.2+3.7−0.1−0.3=11.1、平均2.22、15→16日偏差差−3.8を再計算。仮想負荷6 kW、盤内54℃を検算。
- 出典：本文章refsおよびreferencesの各節・確認日。CODE L25–68で日界・格子・列長・欠測・8/30年・丸め・7日遅れを確認。OMはERA5データ説明、ECは2023年版の正時解析値と時間内最大の違い、JMA/JSTAT/WMOは基準期間・定義、OBSは測器、ACT/NORMは大阪日別値、HEAT/EPAは熱輸送・都市熱環境、WBGTは暑さ指標、MLITは国の技術基準の位置付け。具体的な法令閾値・過去問は未照合のため記載しない。Wikipediaは上位概念・偏差一般へのリンクのみ、独自説明。
- 実データ：E03で2024-08-13～17大阪観測所の最高値と1991–2020年公表日別平年値（30資料年、℃）を日付突合、表の小数1桁、利用列に欠測なし。差を独自計算。ERA5のAPI実通信や保存は未実施で実際のWX.05値は未取得。現行レコードの固定値なし。
- 図：全て自作SVG、外部写真・図版転載なし。実物写真はOBS公式ページに装置例があるが再配布条件の個別確認なしのためリンクと断面模式図を採用。図の数値は明示した仮定またはACT/NORM。縮尺不同。360/390px実ブラウザ表示未試験。図ごとの位置・仮定は以下。

|図ID|本文位置|種類|問い・結論・根拠|出典|
|---|---|---|---|---|
|seasons|B01|棒グラフ|仮想例。冬は+8℃、夏は+2℃。棒の高さは絶対最高値であり、差と危険性は別。|本文の仮定・計算に基づく自作グラフ|
|calendar|B02|時間・分布グラフ|仮想の年別標本の一部。…は中間年の模式表示であり実値ではない。平均には通常30年の全値を使う。|本文の仮定・計算に基づく自作グラフ|
|diurnal|B03|時間・分布グラフ|仮想時系列。最高32℃は等しいが高温継続時間・最低値が異なる。|本文の仮定・計算に基づく自作グラフ|
|surface|B03|地表断面|模式断面。乾燥時に顕熱への配分が増え得る。矢印は定性的であり定量値・実測ではない。|自作模式図／HEAT、EPA|
|mean_not_mode|B04|棒グラフ|仮想5標本。平均12℃だが最頻値は10℃。|本文の仮定・計算に基づく自作グラフ|
|family|B05|体系図|概念上の関係。最高系は赤、最低系は青、平均は緑、時系列は灰。実際の取得系列の結合を意味しない。|自作／MASTER、04_SERIES_MAP.md|
|advection|T01|大気断面|仮想温度場。暖かい側から冷たい側へ風が吹けば暖気移流が正になる。地表加熱とは別の項。|本文の仮定・計算に基づく自作模式図|
|max_order|T02|時間・分布グラフ|仮想2年。各年最大の平均30℃に対して時別平均の最大28℃。|本文の仮定・計算に基づく自作グラフ|
|sensor|T03|測定装置断面|気象庁の通風筒の説明を基にした概念断面。赤点が温度感知部。現物写真ではない。|自作／OBS（公式装置写真は参照先）|
|grid|T03|格子図|模式格子。対象日と基準の返却座標を一致させる。格子内の局所温度を保証しない。|自作／OM、CODE|
|bias|T04|時間・分布グラフ|仮想例。真の差+4℃、一定誤差でも+4℃、変動誤差では+6℃。|本文の仮定・計算に基づく自作グラフ|
|leap|T04|暦・標本表|実際の基準期間の閏年一覧。気温値は含まない。現行コードでは8件必要。|自作／CODE|
|previous|T05|時間・分布グラフ|仮想例02。偏差は+5→+4℃。基準上昇の方が大きい。|本文の仮定・計算に基づく自作グラフ|
|rebase|T05|時間・分布グラフ|仮想例03。対象33℃は一定、偏差+5→+3℃。|本文の仮定・計算に基づく自作グラフ|
|timezone|E01|時間帯図|JST日界をUTCへ換算した24時間。UTCの日界はJST9時。|自作／CODE|
|zscore|E02|棒グラフ|仮想例。標準偏差1℃と4℃。zは無次元、確率を直接表さない。|本文の仮定・計算に基づく自作グラフ|
|osaka|E03|時間・分布グラフ|実測と公表平年値。日付で突合。PortalのERA5系列ではない。|気象庁 ACT・NORM（2026-12-08確認、数値を独自再描画）|
|osaka_anomaly|E03|棒グラフ|実データの差を小数1桁で算出。5日平均+2.22℃。負偏差でも絶対最高は33℃以上。|気象庁 ACT・NORMより独自計算|
|trend|E04|時間・分布グラフ|仮想系列。傾向線は説明用で回帰推定値ではない。単一年から傾向を断定しない。|本文の仮定・計算に基づく自作グラフ|
|building|P02|建築断面|仮想事例01。UA=1.5 kW/K、外気36℃、基準32℃。外皮伝熱だけの追加顕熱6 kW。|自作／HEAT、本文の仮定|
|cabinet|P03|設備断面|仮想事例02。発熱×熱抵抗=20 K、外気34℃で盤内54℃。現場では実測・仕様を優先。|自作／HEAT、本文の仮定|
|workheat|P01|棒グラフ|仮想事例04。偏差−2℃でも絶対値33℃。WBGTや作業条件の確認を別途行う。|本文の仮定・計算に基づく自作グラフ|

## 編集自己審査（独立審査ではない）
- 科学 18/20：系列・符号・日界・閏日・不確かさを明示。現地ERA5値の実取得がなく科学検証は部分的。
- 文章 18/20：冬夏逆転から実測・設備判断へ接続。歴史はWMO/JMAの制度に限定。
- 専門 13/15：非線形な極値、移流、誤差共分散、熱負荷を扱う。詳細な境界層モデルは兄弟記事へ委ねる。
- 視覚 12/15：異種のグラフ、装置・地表・建築断面、暦、体系図、格子、実測図を作成。実画面・スマホの視認性未確認、写真なし。
- 実務 9/10：5ケースと公共施設保全、適用条件。自治体個別の仕様・現地計測未確認。
- データ 8/10：気象庁の再現用5日表、別系列の区別。ERA5実取得は未実施。
- 問題 5/5：25独自問、根拠・注意・参照、手計算確認。
- 出典 4/5：確認済公開資料14件、章refs。原典の全節・版履歴を網羅した独立校閲ではない。
- 合計87/100、必要90点未達。改善：現行ERA5取得・独立科学校閲・実ブラウザ表示・図視認性確認、現行完全差分検証。再評価未実施。完成扱いにしない。

## 検証と公開判定
- 構造／編集機械：実行結果を下に追記。実画面（Wikipedia、4タブ、意味色、数式、図、スマホ、暗色、他機能、現在値、学習状態、キャッシュ）全て未実施。色タグは記述のみ。
- 統合承認なし。現行基盤の全ソース・commit不明、差し替えは条件付き候補。公開済み記事への無条件上書き禁止。status 作成中。

### 構造検査：python validate.py --snapshot --pack /mnt/data/wx05_pack

```json
{
  "result": "PASS",
  "basis": "bundled snapshot; latest not verified",
  "items": [
    {
      "id": "WX.05",
      "revision": 2,
      "status": "作成中",
      "characters_text_key": 13221,
      "math_blocks": 13,
      "figures": 22,
      "quizzes": 25,
      "references": 14
    }
  ],
  "limitations": "Structural checks only; not scientific, source or rendering verification. Snapshot mode does not verify current revision or compatibility."
}
```

### 編集機械検査：python editorial_validate.py --snapshot --pack /mnt/data/wx05_pack

```json
{
  "structural": "PASS",
  "editorial_mechanical": "PASS",
  "basis": "snapshot; live revision unverified",
  "items": [
    {
      "id": "WX.05",
      "tier": "important",
      "result": "PASS",
      "characters": {
        "basic": 3320,
        "theory": 3587,
        "evaluation": 3203,
        "practice": 3099
      },
      "total": 13209,
      "minimum_total": 8000,
      "standard_target": 12000,
      "target_is_advisory": true,
      "tag_counts": {
        "【最重要】": 5,
        "【原理】": 4,
        "【実務】": 6,
        "【注意】": 6,
        "【発見】": 4
      },
      "quizzes": 25,
      "figures": 22,
      "issues": []
    }
  ],
  "limitations": "No scientific, originality, evidence, human review or live rendering certification."
}
```


## 追補：全月実測再検算（2026-12-08）

ACT・NORMを再閲覧。対象列は日最高、平年期間1991～2020、資料年数30。APIのERA5日別取得URLは応答確認不可。

|日|最高℃|平年℃|差℃|
|---:|---:|---:|---:|
|1|37.3|33.9|+3.4|
|2|37.8|34.0|+3.8|
|3|37.8|34.0|+3.8|
|4|38.3|34.1|+4.2|
|5|35.3|34.1|+1.2|
|6|36.7|34.1|+2.6|
|7|35.9|34.1|+1.8|
|8|36.1|34.1|+2.0|
|9|37.0|34.1|+2.9|
|10|34.8|34.1|+0.7|
|11|35.1|34.0|+1.1|
|12|35.8|34.0|+1.8|
|13|37.6|34.0|+3.6|
|14|38.1|33.9|+4.2|
|15|37.6|33.9|+3.7|
|16|33.7|33.8|-0.1|
|17|33.5|33.8|-0.3|
|18|37.1|33.7|+3.4|
|19|31.2|33.6|-2.4|
|20|32.8|33.6|-0.8|
|21|34.9|33.5|+1.4|
|22|35.9|33.4|+2.5|
|23|35.5|33.3|+2.2|
|24|36.0|33.2|+2.8|
|25|35.9|33.0|+2.9|
|26|36.1|32.9|+3.2|
|27|35.8|32.8|+3.0|
|28|33.3|32.6|+0.7|
|29|29.0|32.5|-3.5|
|30|36.2|32.4|+3.8|
|31|28.7|32.2|-3.5|

正25日、負6日、最高35℃以上22日、平均偏差+1.81℃。Decimalで検算。
図osaka_month：E03、棒グラフ、月全体の正負の連続と反転を確認、ACT/NORMの表示値から自作、転載なし。

## 追補：気象庁の基準作成法と再審査

JMASTAT26：令和8年8月1日改正の気象観測統計指針 第1部、本文p.132–133（PDF 138–139ページ）の画像を確認。9日×3回のKZフィルタと閏日補間をT04に明示。完全データ仮定で有効範囲前後12日を導出。Portal側の単純同日平均とは別。

ローカル代替プレビュー：Chromium＋Playwright、生成した一時HTML（納品対象外）でWikipedia要約・4タブ・タグ5色・図版・問題開閉を描画。360/390/1280px×ライト/ダーク計6条件、全タブで横方向のページはみ出し・画像の読込失敗なし。全SVGのtext境界を検査しviewBox外なし。数式はLaTeX文字列の表示のみ、組版エンジン未検証。図内ラベルの重なり・実機での可読性は完全保証しない。実Portalの表示、意味色実装、現在値、キャッシュ、学習状態、他機能、統合は未実施。

{
  "preview": [
    {
      "width": 360,
      "theme": "light",
      "errors": []
    },
    {
      "width": 360,
      "theme": "dark",
      "errors": []
    },
    {
      "width": 390,
      "theme": "light",
      "errors": []
    },
    {
      "width": 390,
      "theme": "dark",
      "errors": []
    },
    {
      "width": 1280,
      "theme": "light",
      "errors": []
    },
    {
      "width": 1280,
      "theme": "dark",
      "errors": []
    }
  ],
  "svg_bounds": []
}


再評価（自己審査）：科学19/20（気象庁KZ・閏日を原典で確認）、文章18/20、専門13/15、視覚13/15（代替表示と全図の境界チェックを実施、実機・本番未検証）、実務9/10、データ9/10（全31日の原典転記と集計）、問題5/5、出典4/5。合計90/100。編集自己評価の必要条件到達。ただし独立審査なし、実画面・API・統合未検証のため作成中を維持。revision 2は前回未適用の場合の差し替え候補。

## 最終追補版の再検証（前版の検査結果を置き換える）

- Chromium代替表示の再試験：6条件全てエラーなし、全23図の文字viewBox外なし。
- 構造検査：python validate.py --snapshot --pack /mnt/data/wx05_enhanced
```json
{
  "result": "PASS",
  "basis": "bundled snapshot; latest not verified",
  "items": [
    {
      "id": "WX.05",
      "revision": 2,
      "status": "作成中",
      "characters_text_key": 14638,
      "math_blocks": 14,
      "figures": 23,
      "quizzes": 25,
      "references": 15
    }
  ],
  "limitations": "Structural checks only; not scientific, source or rendering verification. Snapshot mode does not verify current revision or compatibility."
}
```
- 編集機械検査：python editorial_validate.py --snapshot --pack /mnt/data/wx05_enhanced
```json
{
  "structural": "PASS",
  "editorial_mechanical": "PASS",
  "basis": "snapshot; live revision unverified",
  "items": [
    {
      "id": "WX.05",
      "tier": "important",
      "result": "PASS",
      "characters": {
        "basic": 3320,
        "theory": 4123,
        "evaluation": 4083,
        "practice": 3099
      },
      "total": 14625,
      "minimum_total": 8000,
      "standard_target": 12000,
      "target_is_advisory": true,
      "tag_counts": {
        "【最重要】": 5,
        "【原理】": 4,
        "【実務】": 6,
        "【注意】": 6,
        "【発見】": 5
      },
      "quizzes": 25,
      "figures": 23,
      "issues": []
    }
  ],
  "limitations": "No scientific, originality, evidence, human review or live rendering certification."
}
```
- 最終判定：構造PASS／編集機械PASS／編集自己審査90点／代替表示の限定試験PASS／本番表示・統合未実施。作成中。

## 最終クリア確認（2026-12-08）

- 最新公開mainの個別本文・statusを再取得し、正式ID WX.05、名称、単位、revision 1、作成中の一致を確認。今回のrevision 2候補は維持。全リポジトリcloneはDNS解決不能のため未実施。
- 確認URL：https://raw.githubusercontent.com/SatoshiSuzuki3104/study-portal/main/assets/world-encyclopedia/items/WX.05.json および https://raw.githubusercontent.com/SatoshiSuzuki3104/study-portal/main/assets/world-encyclopedia/status/WX.05.json 。公開mainの対象ファイル照合と、全リポジトリに対する機械検査は別。
- MathJax実描画：Chromium、ローカルmathjax-fullのtex-svg.js、base/ams、SVG出力、360/390/1280px・ライト/ダークの6条件。14数式ブロックすべてにSVGを生成し、数式エラー・ページ横はみ出しなし（各条件14本、計84描画）。本番に同梱されたMathJaxや本番CSSでの検証ではない。
- 公開extra510.py L38–56のWX.05算出部分を再現した合成データ試験（元モジュールそのものの実行ではない）：通常日30年・正偏差、負偏差、29年で非出力、基準値欠測で非出力、対象値欠測で非出力、閏日8年、閏日7年で非出力の7ケース合格。実観測値ではない。
- ERA5 APIへの通信はWeb取得不可、ローカルDNS解決不能。実データの応答・格子・日界・欠測・保存は未確認。
- 公開Pagesへの接続も失敗。現在値・本番4タブ/意味色/数式/図・学習状態・キャッシュ・オフライン・旧記事回帰・整備一覧は未確認。
- 編集自己評価は90点を維持（独立審査なし）。本文自体は完成稿、構造・編集機械・限定ローカル表示・数式描画・算出ロジック再現は合格。本番統合・実通信の合格を偽装しない。契約上の作成中を維持し、前回未適用のrevision 2候補の最終検証版として扱う。

MathJax試験結果：
```json
[
  {
    "width": 360,
    "theme": "light",
    "svg": 14,
    "errors": 0,
    "overflow": false,
    "scrollable": 0
  },
  {
    "width": 360,
    "theme": "dark",
    "svg": 14,
    "errors": 0,
    "overflow": false,
    "scrollable": 0
  },
  {
    "width": 390,
    "theme": "light",
    "svg": 14,
    "errors": 0,
    "overflow": false,
    "scrollable": 0
  },
  {
    "width": 390,
    "theme": "dark",
    "svg": 14,
    "errors": 0,
    "overflow": false,
    "scrollable": 0
  },
  {
    "width": 1280,
    "theme": "light",
    "svg": 14,
    "errors": 0,
    "overflow": false,
    "scrollable": 0
  },
  {
    "width": 1280,
    "theme": "dark",
    "svg": 14,
    "errors": 0,
    "overflow": false,
    "scrollable": 0
  }
]
```

構造検査再実行：`python validate.py --snapshot --pack /mnt/data/wx05_final`
```json
{
  "result": "PASS",
  "basis": "bundled snapshot; latest not verified",
  "items": [
    {
      "id": "WX.05",
      "revision": 2,
      "status": "作成中",
      "characters_text_key": 14638,
      "math_blocks": 14,
      "figures": 23,
      "quizzes": 25,
      "references": 15
    }
  ],
  "limitations": "Structural checks only; not scientific, source or rendering verification. Snapshot mode does not verify current revision or compatibility."
}
```
編集機械検査再実行：`python editorial_validate.py --snapshot --pack /mnt/data/wx05_final`
```json
{
  "structural": "PASS",
  "editorial_mechanical": "PASS",
  "basis": "snapshot; live revision unverified",
  "items": [
    {
      "id": "WX.05",
      "tier": "important",
      "result": "PASS",
      "characters": {
        "basic": 3320,
        "theory": 4123,
        "evaluation": 4083,
        "practice": 3099
      },
      "total": 14625,
      "minimum_total": 8000,
      "standard_target": 12000,
      "target_is_advisory": true,
      "tag_counts": {
        "【最重要】": 5,
        "【原理】": 4,
        "【実務】": 6,
        "【注意】": 6,
        "【発見】": 5
      },
      "quizzes": 25,
      "figures": 23,
      "issues": []
    }
  ],
  "limitations": "No scientific, originality, evidence, human review or live rendering certification."
}
```

---

# WX.05 最高気温平年差 r3 検証

基準main 4d43303e47180b4e1800b6ca6fb216a80740d5a9。単位 ℃、revision 2→3、status 作成中。

| 段階 | 字数（数式・問題含む場合あり） | 図 | 問題 | 数式 |
|---|---:|---:|---:|---:|
| L1 | 162 | 1 | — | — |
| L2 | 1046 | 3 | — | — |
| L3 | 4993 | 7 | 5 | 6 |
| L4 | 18073 | 23 | 25 | 14 |

4タブ20章を保持。章・ブロック・図ID・出典参照、本文/statusの整合、段階字数、原本とreferencesの完全一致を検査。基準mainで全図版パスの実在確認済み。既存出典の気象庁原典ページを2026-12-08に再取得し一部数値を照合。全数値・出典・図の権利の独立再監査は未完。現行台帳の系列とアダプタを確認し、実測とモデル・派生値を区別。現在保存値の真正性は保証しない。既存図版を利用、新規素材なし。

品質90点以上・完成認定は保留（原典・図版・実画面の独立監査未完）。ローカルvalidate.py・Node・Playwright未実行（GitHub直接clone不可）。CIはPRで別途確認。PC/iPad/スマホ実機・テーマ・Pages未確認。

変更：items/WX.05.json、status/WX.05.json、notes/WX.05/CHANGELOG.md、notes/WX.05/VALIDATION.mdのみ。

出典：
- Historical Weather API: https://open-meteo.com/en/docs/historical-weather-api
- extra510.py: https://raw.githubusercontent.com/SatoshiSuzuki3104/study-portal/main/world_backend/extra510.py
- world500_catalog.json: https://raw.githubusercontent.com/SatoshiSuzuki3104/study-portal/main/world500_catalog.json
- 平年値ダウンロード: https://www.data.jma.go.jp/stats/data/mdrr/normal/index.html
- 気象観測統計の解説 第5章 平年値: https://www.jma.go.jp/jma/kishou/know/stats/dounyu_5.html
- WMO Climatological Normals: https://community.wmo.int/site/knowledge-hub/programmes-and-initiatives/climate-services/wmo-climatological-normals
- ERA5: 2 metre temperature: https://confluence.ecmwf.int/pages/viewpage.action?pageId=358887899
- 地上気象観測: https://www.jma.go.jp/jma/kishou/know/chijyou/surf.html
- 大阪 2024年8月 日ごとの値: https://www.data.jma.go.jp/stats/etrn/view/daily_s1.php?prec_no=62&block_no=47772&year=2024&month=8&day=&view=
- 大阪 8月 日別平年値 気温: https://ds.data.jma.go.jp/obd/stats/etrn/view/nml_sfc_d.php?block_no=47772&day=&month=08&prec_no=62&view=a2s&year=2024
- 当サイトで提供する暑さ指数について: https://www.wbgt.env.go.jp/wbgt_detail.php
- 官庁営繕の技術基準: https://www.mlit.go.jp/gobuild/gobuild_tk2_000017.html
- University Physics Volume 2 §1.6 Mechanisms of Heat Transfer: https://openstax.org/books/university-physics-volume-2/pages/1-6-mechanisms-of-heat-transfer
- Frequent Heat Island Questions and Resources: https://www.epa.gov/heatislands/frequent-heat-island-questions-and-resources
- 気象観測統計指針 第1部（令和8年8月1日改正）: https://www.jma.go.jp/jma/kishou/know/stats/shishin/shishin_all.pdf#page=138
