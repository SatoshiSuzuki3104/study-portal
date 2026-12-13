# FIN.37 revision 1 検証記録
- 基準 main: 891feea66935fe5761d3923374bc74226e114a21、割当固定基準: 271f3f23316ff174062c369ef58f9436750bf624、配列468番。正式名・USD・年次・JPN・NY.GDP.MKTP.CDを照合。
- 個別教材・旧FIN分類・manifestの確認済み。open PRのタイトル棚卸しと関連6 PRのファイル一覧に対象なし。全PRの差分照合ではない。
- 原典: WDIの定義、年次、CC BY 4.0、API 3年の応答値と更新日、デジタル庁・内閣府の概念資料、日英Wikipediaを参照。原典APIは教材例のみであり、NEXUS保存・読戻し・取得処理は未検証（別担当）。
- JS作成時の独立構造チェック: {"chapters":true,"chars":4545,"math":6,"quiz":9,"refs":5,"figures":3,"chapterRefs":true,"figureRefs":true,"depthRefs":true,"emphasis":true,"gdpGrowth":-4.443615901630671,"calc":-0.15999999999999992}。資格3件は基準HTMLのQ定義、関連4 IDはカタログ照合。数式・単位・丸め手計算照合。図2は仮想、1は原典データを帰属付きで自作描画。
- 正式validate.py、JSON Schema完全検査、SVG実レンダリング、MathJax、テーマ・狭幅Safari/Chromium、学習状態・キャッシュ回帰、最新HEAD CI、A/B相互レビュー、マージ、公開は未実施／未確認。公式指標カードは変更せず外部依存として別集計。
- 課題：正式検証と相互レビューを完了するまで作成中のまま。

## revision 2 — 2026-12-09
- 固定カタログとmainのID順序一致、正式名称・USD・年次、旧教材なし、PR #350のHEAD照合。main extra518.pyでFIN.37/NY.GDP.MKTP.CD/年次取得経路を読み取り確認。取得保存の実証は別担当。
- 世界銀行WDI APIの3年値（2022:4447976207314.78、2023:4384854269961.93、2024:4190008188358.57、lastupdated 2026-11-11）を再照合、DEC方法・内閣府SNA・版一覧・日英Wikipediaを再確認。円建てGDP/DEC係数/実質成長の別APIは今回応答取得不能、実値分解なし。仮想例と公表統計を区別。
- 作成時JS schema部分検査、章・図・深度・数値照合: {"chars":7272,"math":12,"quiz":25,"figures":9,"refs":8,"related":9,"qualifications":2,"schemaSubsetErrors":[],"checkRefs":true,"master":true,"chapters":[5,5,5,5],"svgSafety":true,"calc":{"growth2024":-4.443615901630682,"index2023":98.58088410524668,"index2024":94.20032826317782,"threshold":140,"deflator":107.84313725490196}}。正式Draft202012Validator/validate.pyとは別、図の実描画未確認。L3は原文参照により更新。WX.01 rev7との同じtext/key計数比較:17627字/23図/30式/25問。FIN.37は7272字/9図/12式/25問。分野差の統一判定は統括レビュー待ち。
- revision 1のCI合格は新HEADへ流用しない。正式validator・個別ブラウザ／実機・独立レビュー・新HEAD CI・マージ・公開は未確認。作成中を維持。

## revision 3 — 2026-12-09
- 最新main e0f414bbaad6ff6ac5b5fc267bfae2c77d054387、固定700 ID順序一致、FIN.37の正式名称・USD・year、資格pe/pe2のID/名称一致、main個別パスなし。旧HEAD 303fc7c3f09c94d3b6fca56c74af92b344361182 のB担当部分レビュー（#249 comment 7540591013）およびCI 48229977559 successを確認。新HEADの証明には流用しない。
- WDI 2022–24年のAPI応答、DEC、GDPメタデータの完全URL、デジタル庁、内閣府SNA定義・版一覧・窓口、国交省の積算資料と見積書式の掲載ページ、技術士試験案内・合否基準を確認。掲載PDFの内容まで確認したとは扱わない。NEXUSコード・観測マスターを固定SHAで参照。
- 装飾候補を段落ごとに重複排除して静的集計、上限超過0。実レンダリングは未確認。作成時検査 {"chars":7787,"figures":9,"math":12,"quiz":25,"refs":14,"chapterRefs":true,"depth":true,"over":[],"paired":true}。旧図・式・独自問題は変更しない。正式Python validator、端末、全面独立レビュー、最新CI、マージ、公開は未確認。環境DNS制約を再確認、共通基盤の変更なし。作成中を維持。
