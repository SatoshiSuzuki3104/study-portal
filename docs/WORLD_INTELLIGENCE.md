# WORLD INTELLIGENCE

現行の起動時は技術学習を表示する。起動画面の「本日のダイジェスト」から、世界観測の直前にある「世界知識」を開ける。日付の境界は日本時間。Atomの更新日時とe-Govの公布日は発表・公開時刻と区別して表示する。

## 配信経路

- 公開リポジトリの標準Linux runnerで07:37・18:37 JSTに収集する。手動実行も同じ日内上限を使う。まったく同じスロットの再実行は配信済みなら終了する。観測は一日一回、約105キーワードを9件ずつ交代で取得する。429/503の取得元は待機してから再開する。
- 取得元と関連付けは `frontend/intelligence/`。RSS/RDF/Atom、e-Gov法令API v2、Wikidata API、Wikimedia PageviewsのHTTPS GETのみ。許可ホスト、レスポンス上限2 MB、取得タイムアウト、ETag/Last-Modifiedを適用する。広告・論説の既知の表記を除外し、原典提供の短い抜粋と見出しだけを保持する。
- 公開情報のJSONは専用ブランチ `world-intelligence-data` に保存する。静的ホーム用、日次ニュース用、法令履歴、キーワード別観測を分ける。ニュースの整形済みメタデータは直近31日・最大2500件。日次の件数と振り返りは保存した範囲の集計。既存収集・Supabase・学習履歴の保存契約への接続を追加しない。
- ブラウザーは表示時に必要なJSONのみを匿名取得する。取得エラー時は世界知識専用の IndexedDB にある最終取得分と日時を表示する。当日以外の見出しを本日の新着欄に掲載しない。アプリと項目台帳のオフライン読込には既存PWAを使う。
- 収集停止はリポジトリ変数 `WORLD_INTELLIGENCE_PAUSED=1`。UIのロールバックは対象マージをrevertしたPRで配信版と生成物を一括で戻す。データブランチは配信履歴のため保持できる。削除やDB作業は不要。

## 指標

| 対象 | 実際の取得範囲 |
| --- | --- |
| RSS／Atom | 許可した公的発表、専門機関・学会、NHK・BBCの見出し。収集方法が未確認の発表元は「収集待ち」 |
| e-Gov | 公布法令一覧と既存法規教材の5法令の版履歴（各最大30版） |
| Wikidata | 日本語・英語のラベル、別名、Wikipediaの対応記事。NEXUSの固定キーワードIDとは別に原典IDを記録 |
| Wikimedia | 日英Wikipediaの月別閲覧数。各記事を独立して表示し、月次データがない箇所は欠測として描画 |
| GDELT | DOC APIが503。安定した実応答を確認できるまで保留 |
| OpenAlex | 匿名リクエストが429。公式資料に無料キーと日次利用枠の記載あり。アカウントの無料設定・残量ヘッダー・実応答の確認待ち |
| Google Trends | 安定した無料公式取得手段の確認待ち |

[法令API v2](https://laws.e-gov.go.jp/api/2/swagger-ui/) · [Wikimedia Pageviews](https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/reference/page-views.html) · [Wikidata API](https://www.wikidata.org/wiki/Wikidata:Data_access) · [GDELT DOC](https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/) · [OpenAlex認証・利用枠](https://help.openalex.org/api/authentication/) · [GitHub Actions 課金条件](https://docs.github.com/en/actions/concepts/billing-and-usage)
