# WORLD INTELLIGENCE

現行の起動時は技術学習を表示する。起動画面の「本日のダイジェスト」から、世界観測の直前にある「世界知識」を開ける。日付の境界は日本時間。Atomの更新日時とe-Govの公布日は発表・公開時刻と区別して表示する。

## 配信経路

- 公開リポジトリの標準Linux runnerで06:07・12:07・18:07 JSTに収集を予約する。定期実行の遅延や欠落に備え、同じ時間帯の37分にも、その枠の配信が未完了の場合に公開メタデータを収集する。予備実行ではAI要約を呼び出さない。観測は最初の収集時に一日一回、約105キーワードを9件ずつ交代で取得する。手動実行で更新できるのは公開メタデータのみ。429/503の取得元は待機してから再開する。
- 取得元と関連付けは `frontend/intelligence/`。RSS/RDF/Atom、e-Gov法令API v2、Wikidata API、Wikimedia PageviewsのHTTPS GETのみ。許可ホスト、レスポンス上限2 MB、取得タイムアウト、ETag/Last-Modifiedを適用する。広告・論説の既知の表記を除外し、原典提供の短い抜粋と見出しだけを保持する。
- 公開情報のJSONは専用ブランチ `world-intelligence-data` に保存する。静的ホーム用、日次ニュース用、法令履歴、キーワード別観測を分ける。ニュースの整形済みメタデータは直近31日・最大2500件。日次の件数と振り返りは保存した範囲の集計。既存収集・Supabase・学習履歴の保存契約への接続を追加しない。
- ブラウザーは表示時に必要なJSONのみを匿名取得する。DAILYは当日分の配信前に、前回配信分の記事と配信日時を明示して表示する。取得エラー時も、端末に保存した前回配信分があれば日時とともに表示する。「収集状況を再確認」で当日分が取得できれば表示を切り替える。アプリと項目台帳のオフライン読込には既存PWAを使う。
- 収集停止はリポジトリ変数 `WORLD_INTELLIGENCE_PAUSED=1`。UIのロールバックは対象マージをrevertしたPRで配信版と生成物を一括で戻す。データブランチは配信履歴のため保持できる。削除やDB作業は不要。

## HOMEのAI要約

- 各定期枠の時刻内に限り、HOMEの直近24時間の最大10記事を一括で送る。記事ID・見出し・発表元・抜粋を使い、並び順を除いた入力のハッシュが前回成功分と同じなら省略する。本文の追加取得は行わない。
- 呼び出し前に公開データブランチの `home-ai-attempts.json` へ当日の枠を記録する。通常のGit pushが成功した実行だけが、その枠を1回使える。失敗・タイムアウト・429時も枠は消費済みとし、再実行・有料モデルへの切替は行わない。
- 最新の成功結果と作成日時を `home.json` に保持する。記事が空のときや失敗時も保持される。HOMEは既存のHTTPキャッシュとIndexedDBで同じJSONを取得する。
- Gemini 3.1 Flash-Liteには既存のGoogle AI Studioプロジェクト `NEXUS-AI` を使う。課金無効と無料枠を確認したキーをActions Secret `NEXUS_GEMINI_API_KEY` から参照し、確認後にRepository Variable `WORLD_INTELLIGENCE_AI_FREE_ONLY=1` を設定する。SupabaseのSecretはGitHub Actionsに自動連携しない。いずれかが欠けていれば呼び出さない。1枠1リクエスト・JST日あたり最大3リクエスト、1応答512出力トークン。提供元のプロジェクト単位の無料枠は既存AI機能と共通。提供元が上限を返した枠の再試行は行わない。課金設定を変更する前は、この変数を解除する。
- 要約のみを停止するには `WORLD_INTELLIGENCE_AI_FREE_ONLY` を解除する。リリースを戻す場合はマージコミットのrevert PRを使う。保存済みの要約と実行枠の履歴はデータブランチに保持する。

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

## HOMEの科学ニュースと最新論文

- 科学ニュースは登録済み発表元の直近24時間から最大3件。最新論文は arXiv の天文・物理・大気海洋フィードの新規プレプリントを直近7日間から最大3件表示する。原典、公開日時、取得できた著者を表示し、査読状況は未確認とする。CC BY 4.0・CC0の抄録抜粋のみ再利用する。
- 定期枠の同じ1リクエストで一般ニュースと科学記事・プレプリントを要約する。個別のAI要約は、同じ資料の抜粋と一致する原文、生成日時、原典リンクとともに表示する。AI要約がない場合は取得済みの公開抜粋を表示する。引用一致の検証と、研究結果の独立検証は別工程。
- HOMEのAI観測考察は世界観測の共通パネル（#628）を開く。利用には既存の世界観測の公開ゲートと認証を適用し、明示操作でのみ実行する。考察には系列ID、提供元、対象期間、事実・仮説の区分と応答受信時点の日時を表示する。
