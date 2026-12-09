# FIN.37 revision 1 検証記録
- 基準 main: 891feea66935fe5761d3923374bc74226e114a21、割当固定基準: 271f3f23316ff174062c369ef58f9436750bf624、配列468番。正式名・USD・年次・JPN・NY.GDP.MKTP.CDを照合。
- 個別教材・旧FIN分類・manifestの確認済み。open PRのタイトル棚卸しと関連6 PRのファイル一覧に対象なし。全PRの差分照合ではない。
- 原典: WDIの定義、年次、CC BY 4.0、API 3年の応答値と更新日、デジタル庁・内閣府の概念資料、日英Wikipediaを参照。原典APIは教材例のみであり、NEXUS保存・読戻し・取得処理は未検証（別担当）。
- JS作成時の独立構造チェック: {"chapters":true,"chars":4545,"math":6,"quiz":9,"refs":5,"figures":3,"chapterRefs":true,"figureRefs":true,"depthRefs":true,"emphasis":true,"gdpGrowth":-4.443615901630671,"calc":-0.15999999999999992}。資格3件は基準HTMLのQ定義、関連4 IDはカタログ照合。数式・単位・丸め手計算照合。図2は仮想、1は原典データを帰属付きで自作描画。
- 正式validate.py、JSON Schema完全検査、SVG実レンダリング、MathJax、テーマ・狭幅Safari/Chromium、学習状態・キャッシュ回帰、最新HEAD CI、A/B相互レビュー、マージ、公開は未実施／未確認。公式指標カードは変更せず外部依存として別集計。
- 課題：正式検証と相互レビューを完了するまで作成中のまま。