# NEXUS Ver.5.0.2 — 世界観測統合・接続検証前の部分実装版

## 状態（2026-12-07 JST、配布時）

ユーザー提供「世界観測日誌 完全実装・残機能統合設計仕様書」1.0を完成基準とする。本版は完成ゲート不合格。原255 IDとGLB.01–08の263 IDを全て維持する。取得コードあり69（旧20＋新49、モデル/再解析/暦計算/カタログ集計を含む。全要求を満たしたID数ではない）、取得コードなし194、実通信確認0、実DB保存確認0、実データ端末表示確認0、運用検証0、承認済例外0。AIR.01はモデル側のみ、実測側は未完了。GLB.06–08は13都市のモデル格子のみ。南極代表局未選定。GLB.01–05は未実装。全263の完成目標を変更しない。

## 今回の差分

- `world502_ledger.json/.csv`：263 IDの台帳（未確定値は未確定、各候補の根拠・ブロッカー・実装段階・取得経路）。CSVはUTF-8 BOM付き。`world_backend/build_catalog.py` で生成。
- `world_backend/expanded.py`：地上/高層気象の時別モデル、大気モデル、大阪湾海洋モデル、13都市の日別予報/再解析。単位・型・地域・JST・日付範囲検査。気圧面が地表下のサンプルは無効化。日平均/最大に時別サンプルを添付。未取得はnullまたはレコードなし。独立した観測時別表ではない。現地日付・全球格子・観測局実測・全時間分解能の要件は残る。ソースの変数/単位は公開仕様を基に実装したが、実通信で照合できていないため既定有効化なし。
- `world_backend/collect.py`：ソース選択probe、履歴の明示日付範囲、新アダプター呼出し。旧ソースの取得承認設定を再利用。定期予報取得の実行可能時間をJST6〜8時/18〜20時に拡大（厳密な予定台帳ではなく暫定。実取得時刻は保持）。
- `world_backend/migration_502.sql` / `backfill.py` / `.github/workflows/world502-backfill.yml`：過去日の再開可能なジョブ台帳とサービス専用RPC。4履歴ソースのみ。JST6:30目標（GitHub Actions遅延あり）、30日ローリング、1回最大7日/ソース、日付指定は最大365日、パーサ版単位で冪等キュー。5/30分/2時間の再試行期限、次回ジョブで再開、4xxの一部をblocked。日別ジョブに少なくとも1値保存した状態をsuccessとするが、全項目成功・公開予定分取得率とは異なる。細粒度の欠測キュー・全ソース公表予定・長期訂正・費用制御は未完了。
- `world500.js`：日記で選択日の観測概要・全分類を読取、後の読込で追加値反映。元の個人日記本文は不変。統合JSONコピー/ダウンロード、日記のみ既存登録コード経由の取込、観測スナップショットは参照のみ（未検証表示、公開観測DB書込なし）、観測CSV、時別モデルサンプル一覧、補完ジョブ状況、複数年期間選択（取得行上限あり）。統合JSONに自己評価履歴・旧版日記を全て復元する機能はない。原バックアップを併用。任意地点・お気に入り・相関・ヒートマップ・日内グラフ・実測予報誤差・手入力観察・管理者UIからのジョブ起動は未実装。統計期間の上限はデータ件数にも依存する。
- `diary418.js` は日記カードの観測概要ボタン追加のみ。`portal4.js` は日記への遷移時に読込を呼ぶ変更のみ。認証、同期、ストレージ、資格登録、Chrome拡張1.2.4、旧ID・ファイル名・公開URL・ロゴは維持。ブラウザ拡張は今回のZIPに含まず更新不要。直接登録のコード本体は同一。

## 接続・導入順序（利用者による権限操作が必要）

1. 5.0.1の個人データJSON、認知訓練JSON、DBバックアップ、GitHubコミットを保全。既存アプリの公開先・DBを削除しない。まずテスト用Supabase/ブランチで試す。
2. ZIP全ファイル（`.github` 含む）を同じ公開先へ上書き。既存個人データのためのSQL再実行は不要。世界観測を導入済みなら `world_backend/migration_502.sql` のみ、未導入なら `world_backend/setup.sql` → `world_backend/migration_502.sql` の順でSQL Editorで実行。サービス権限でだけ書込可。SQLは本環境で未実行。検証前に本番で実行しない。
3. GitHub Repository → Settings → Secrets and variables → Actions。Variables: `WORLD_SUPABASE_URL`（プロジェクトURL）。Secrets: `WORLD_SUPABASE_SECRET`（サーバー用キー。HTML/JS・チャット・リポジトリ本文には絶対に貼らない）。`WORLD_ENABLED_SOURCES` は検証済み・利用条件確認済みソースのカンマ区切り（初回は空のまま）。`WORLD502_BACKFILL_ENABLED` は初回は空/false。既存承認ソースがある場合も新版の再検証前は一時停止推奨。
4. Actions → Daily World Log pilot → Run workflow → `probe`、`sources` に1ソース（下記）、`days=30`。probeはDB書込なし。実レスポンスの値・単位・地点・期間・欠測・提供元利用許諾を照合、ログを保存する。受理件数だけでは合格ではない。成功したソースだけWORLD_ENABLED_SOURCESへ追加。テストDBにcollectを実行し、実データ端末表示・権限を確認する。probeには合成値を送らない。
5. 4履歴ソースの接続・費用・許諾とSQL確認後、`WORLD502_BACKFILL_ENABLED=true` を明示設定すると補完workflowが実行可能になる。手動Run workflowで `days=30` または `start=2026-12-07` / `end=対象末日` を指定。過去予報は作らない。追加接続時の実日付反映を確認。ジョブ状況は世界観測→取得元と運用状況。管理者による再取得は現時点ではActions。公開日付ページの「再読込」は読取だけ。
6. 実データによるT01–T15/A01–A12全件、各ID、7日連続、既存機能の回帰、iPhone/iPadの実機を実施する。正式受入前は接続試験版と表示。

ソース選択（全て現時点では未検証）：

| ID | 内容 | 参照先 |
|---|---|---|
| om_forecast | 旧地点日予報・暦 | https://open-meteo.com/en/docs |
| om_archive | 旧地点日再解析 | https://open-meteo.com/en/docs/historical-weather-api |
| om_hourly | 地上/高層の時別モデル | https://open-meteo.com/en/docs |
| om_hourly_archive | 地上時別再解析 | https://open-meteo.com/en/docs/historical-weather-api |
| om_air | PM2.5等大気モデル（観測局ではない） | https://open-meteo.com/en/docs/air-quality-api |
| om_marine | 大阪湾海上モデル（潮位局実測ではない） | https://open-meteo.com/en/docs/marine-weather-api |
| om_cities / om_cities_archive | 13都市モデルJST日値 | 上記気象予報/再解析仕様 |
| noaa_swpc | NOAA推定Kp | https://www.spaceweather.gov/products/planetary-k-index |
| usgs | 世界M4.5以上地震カタログ | https://earthquake.usgs.gov/fdsnws/event/1/ |

## 優先残作業の根拠

- PM2.5実測：大阪市は市内測定局と24時間速報の提供を公表。野中小学校等の候補を確認したが、局ID・継続機械取得経路・品質・許諾が未確定。https://www.city.osaka.lg.jp/kankyo/page/0000471521.html 、https://www.city.osaka.lg.jp/kankyo/page/0000600433.html 。確定履歴候補 https://tenbou.nies.go.jp/download/index.html 。
- 淀川水位：本川毛馬（候補局ID 306041286606130）、枚方（306041286606090）の公開観測所情報を確認。塚本に対応する代表局・水位基準面・継続取得方式は未確定。https://www1.river.go.jp/cgi-bin/SiteInfo.exe?ID=306041286606130 。
- 全球極値：NOAA GHCNhは全球の陸上固定局時間値を提供する候補。観測網の範囲/欠測/品質/実データ・取得費用を調査し、JST時間窓で集計する必要。日次現地日界/UTC日界の資料をJST極値に代用しない。https://www.ncei.noaa.gov/access/search/datasets/global-historical-climatology-network-hourly/ 。モデル全球格子製品は別途選定し、極値/面積加重平均と陸海範囲を検証。都市一覧から全球極値を推定しない。
- NOAA太陽風製品は形式変更があるため、旧配列形式だけを前提にしない。最新公式形式、時刻、観測衛星/品質の確認後実装する。

## 費用・ロールバック

実運用量は未計測。追加課金なしの設計目標、費用保証なし。原仕様255日次行で年間93,075行（263なら95,995行、単一地点・単一版の仮定）。モデル予報の版、13都市、日内24サンプル、改訂・ログにより増える。実測使用量、API利用制限、GitHub Actionsの分数、Supabase DBサイズ、書込回数を確認後、頻度・履歴範囲を調整。無断課金・削除はしない。現在は自動容量警告、保持・圧縮の管理機能未実装。無料枠の見込み金額を確定できない。

問題時はActionsで2つの世界観測workflowを停止、Variablesを空/falseにし、GitHubの5.0.1コミットへ戻す。既存個人データに手を加えない。追加SQLは観測専用テーブルのみ。観測データも保全し、破壊的DROPは自動実行しない。旧UIでも既存world500表を読める。復元試験は未実施。

## 完成ゲート

正式受入 T01–T15 = 0/15（部分的な合成・静的試験は別）、A01–A12 = 0/12（A01のID照合のみ部分確認）、未承認例外194以上（69の実運用検証も未完了）。7日連続試験0日。実API直接接続は4エンドポイントDNS失敗、WebでのAPI応答取得も失敗。DB/Actionsの操作権限・実データ取得環境なし。本版は部分実装であり全体の完成納品ではない。

---

# NEXUS Ver.5.0.1 — 統合README

旧称：技術資格 Study Portal。Network of Experience, Knowledge, Understanding and Study（経験・知識・理解・学習をつなぐ拠点）。NEXUS は「つながり」を意味し、Xには分野横断の意味を重ねた創作名称。

## 5.0.1 ブランド更新（2026-12-07 JST）

- 5.0.0を基に、画面名・ブラウザタイトル・PWA名・ロゴを更新。採用した第4案の原画像を192px/512pxへ縮小。
- PC・iPhone・iPad共通のPWA。既存のGitHub Pages公開先、HTML名、manifest ID・start_url・scope、保存キー、DB、登録コード、通信方式は維持。キャッシュ版のみ更新。
- 5.0.0から更新する場合、バックアップと同期を確認し、同じフォルダ・公開先へZIP内の全ファイル（隠しフォルダ含む）を上書きする。PCはCtrl+F5、スマホは再起動・再読込。ホーム画面の名称やアイコンが古いままなら、ブラウザ版で既存データと同期を確認してからホーム画面の追加をやり直す。アプリデータの削除は不要。
- 旧ブックマークレットはプロトコルを変更していないため維持できる設計。新名称の表示を希望する場合だけ再登録する。拡張機能の変更なし。世界観測の設定・取得の検証状態は5.0.0のまま。
- 以下の5.0.0および旧版資料は履歴として保全。

---

# 技術資格 Study Portal Ver.5.0.0 — 統合README

2026-12-07。最新の導入・利用方法を最初に、旧版の変更履歴と説明書を後半に統合しました。旧版手順は当時の仕様の記録であり、現在の操作には先頭の説明を優先してください。

## 1. 更新方法（既存データの維持）

1. 4.1.9で通常のJSONバックアップと端末全記録の保全用JSONを取得し、同期済みを確認。認知・記憶トレーニングは個別JSONも取得。他端末・タブを閉じる。
2. ZIPの中身を、これまでと同じGitHub Pages公開先またはローカルフォルダへ上書きする。従来の `技術資格 Study Portal Ver.2.6.html` は改名しない。アプリ本体の版は5.0.0。
3. 旧 `README_*.txt` と `TEST_*.txt` は新ZIPには含まない。上書きだけでは旧ファイルが残るので、旧説明書・旧テスト報告だけを選択して削除してよい。学習データ、バックアップ、HTML、JS、アイコン等を削除しない。以前のREADME内容はこのファイルに収録（入手可能な範囲）。
4. Ctrl+F5で再読み込み、ヘッダーの5.0.0を確認。必要に応じ5.0.0の直接登録・共通コピーのブックマークレットを再登録。従来の資格・テキスト直接登録の通信形式は変更していないので、4.1.8用タブなしChrome拡張は変更なし（本番組合せ未検証）。
5. 従来の学習・日記を使うだけならSQL再実行は不要。既存DB名、ログイン、同期・保存コードを維持。世界観測の定期取得のみ別途下記設定が必要。

## 2. Ver.5.0.0の変更

- 横幅基準を統一。資格学習の左メニューは維持し、他5モードは共通の最大幅1360px（内側余白込み）。共通教材登録、タイトル、メインカードの左右端を一致させる。スマホでは左右12px。
- テキスト準備直下に「コピー＋ChatGPTを開く」を追加。書籍名のみ必須、章節・印刷ページは画像から読む。依頼IDを保存する従来方式は維持。
- 日記は音声入力前提。日記プロンプト最後に日記記述欄を追加し、本人の発話を根拠にする。日付を世界観測・日記・世界観測統計で共有。
- 日記内に世界観測・世界観測の統計を追加。添付仕様12分類255候補、20候補を接続試験対象として実装。実通信確認済み・有効化済みのソースは0件（納品時点）。画面に架空の観測値は入れない。
- 実装仕様は `IMPLEMENTATION_SPEC.md`（現行実装の差分、原仕様全文、未実装・試験状況）。テスト履歴は `TEST_REPORT.txt` に統合。

## 3. 世界観測の使用方法と初回設定（試験導入）

画面だけは今すぐ使える。日記 → 世界観測 → 日付、検索、分類開閉。未接続は未取得と表示。統計は観測種別・地点・提供元を分離。日記本文・AI評価は世界観測で更新しない。

定期取得には既存SupabaseとGitHub Actionsを使う。アプリの端末起動に依存しない。ただしActionsは定刻保証なし。GitHub Pagesの静的HTML単体では自動取得できない。

1. Supabaseの既存プロジェクトでバックアップ後、SQL Editorに `world_backend/setup.sql` を貼り付け、一度だけ実行。既存 `study_portal_state` 等は変更せず `world500_` で始まる3テーブルと2関数のみ追加する。SQL実行前に内容を確認する。納品時点で実DB未検証。
2. GitHubの同じリポジトリのデフォルトブランチに `.github/workflows/world500.yml` と `world_backend/collect.py` を配置。ZIPの隠し `.github` フォルダも必要。GitHub Actionsを有効化する。既存のPages方式は変えない。
3. GitHubの Settings → Secrets and variables → Actions の Variables に `WORLD_SUPABASE_URL`（既存プロジェクトURL）を設定。Secretsに `WORLD_SUPABASE_SECRET` を設定（Supabaseのサーバー専用Secret key、旧service_roleもコード上対応）。このキーはDB全体への強い権限を持つ。信頼できる本人管理リポジトリのみで使用し、ChatGPT、ソースコード、公開リポジトリ、画面のキー入力欄へ絶対に貼らない。キーを不必要に共有しない。運用が不安なら専用プロジェクトや権限限定の方式を検討する。Portalの既存Publishable/anon keyはそのまま。世界観測テーブルは公開環境値のみ匿名読取可、匿名書込不可を意図したRLS設定。
4. Actions → Daily World Log pilot → Run workflow → mode=probe, days=30。これは外部取得の接続・形式試験のみでDBへ書き込まない。各ソースの件数・日付・エラーを確認し、原典照合、利用条件確認後、成功したソースのみ `WORLD_ENABLED_SOURCES`（Variables）へカンマ区切りで指定（候補：om_forecast,om_archive,noaa_swpc,usgs）。空欄のままでは収集しない。
5. mode=collect を手動実行してSQL・保存・Portal表示の試験。続けて7日間検証し、公開予定件数に対する取得率と品質を確認。必要に応じ mode=backfill, days=30（対応は再解析とUSGSのみ、確認後365まで）。過去の予報は新規生成しない。実測の代替として再解析を使わない。
6. 有効化後は毎時10分のスケジュールで実行（予報はJST6時・18時の取得、その他は毎時試行）。時刻は開始遅延の影響を受ける。実行されていない時間の予報を補造しない。収集停止は `WORLD_ENABLED_SOURCES` を空にするかWorkflowを無効化する。Portalの「再読込」は保存済みのデータの読取のみ。
7. 端末のPortalで接続設定済みなら公開観測用テーブルを読み取る。キャッシュは別IndexedDB・直近30日読込分。日記・学習・既存同期の保存先に観測データを入れない。バックアップは従来通り、観測データは日付別JSON出力。クラウド側の容量・請求・Actions制限を各サービス画面で監視し、無料枠を保証しない。

実接続、7日連続取得、DB SQLの実行、正式な観測局データ、予報誤差検証、任意地点の変更、高層・潮汐・河川・電力・経済等は未検証または未実装。255項目の全自動取得完了版ではない。候補数と動作確認済み数を混同しない。

## 4. 現行の主要機能

| モード | 操作 |
|---|---|
| 資格学習 | 科目・年度・問を選択 → プロンプトをコピー＋ChatGPT → 添付 → 解説登録。登録と本人の学習完了は別。 |
| 自治体実務 | 架空案件の5工程、案件共有台帳・成果物・引継ぎ・照合。個別教材の解説・作成・審査・探索。 |
| 論文探究 | 分野・探索方式を選択、候補登録・詳細解説・学習記録。 |
| テキスト学習 | 書籍名、任意の版・分野・章節。画像からページ・章節を読取り、登録後に数字で修正。 |
| 日記 | 共通日付 → コピー＋ChatGPT → 貼付け後、マイクで自由記述。1/5/10行・詳細、質問一覧、AI推定と自己評価の推移。 |
| 世界観測（日記内） | 公開データの候補台帳、日付切替・系列別表示、グラフ・JSON。外部取得は別設定。 |
| 認知・記憶 | 6課題、固定・自動難度、評価基準、独立した端末内記録。 |

## 5. 旧版の履歴・当時の説明書（原資料を統合）

### Version 1系（現存HTMLから確認した内容）

- 1.0～1.4：元ファイル・当時のREADMEを今回の作業環境では確認できていないため、詳細は未確認。推測で埋めない。
- 1.5：現存 `資格学習ポータル_v1.5.html` に過去問、ChatGPT解説URL、解説モード、学習到達度、自己解答、学習分析、当時の横断ライブラリ・シミュレーターを確認。
- 1.6：現存HTMLで読書テーマ4種類（白、ダーク、薄緑、セピア）を確認。
- 1.7：現存HTMLで情報処理安全確保支援士のIPA年度・春秋・公式問題参照機能の変更を確認。
- 1.8：現存HTMLで大問数の任意登録欄を確認。
- 以降は、入手した原README・利用ガイドの本文を保存する。重複内容は同一ハッシュで除外。旧版のファイル名、操作、データ移行方法、未検証事項は歴史的記録であり現版には適用しない。


---

### 2.0 原資料：README.md

出典ファイル：`Study_Portal_Ver2.0.zip`

# 技術資格 Study Portal Ver.2.0 — 導入ガイド

## 1. 構成と費用

Ver.1.8のHTMLをベースに17資格区分・73科目・4テーマ・全解説モード・既存の学習記録機能を保持し、Supabase Auth＋PostgreSQL REST APIによる実同期を追加しました。サーバー側でリビジョン照合（CAS）を行います。GitHub Pagesで静的ファイルをHTTPS公開するため、専用サーバー・OpenAI API・有料ドメインは不要です。Supabase FreeとGitHub Freeの公開リポジトリを使い、各無料枠内なら月額0円。Supabase Freeは500 MBのDB枠、低活動が約1週間続くと一時停止の可能性があります。料金条件は https://supabase.com/pricing と https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https を確認してください。

| ファイル | 内容 |
|---|---|
| public/index.html | Portal本体（Ver.1.8の内容を拡張） |
| public/cloud.js | ログイン・データ同期・競合・移行処理 |
| public/manifest.webmanifest | PWA定義 |
| public/sw.js | オフライン用アプリキャッシュ |
| public/icon-192.png、icon-512.png | ホーム画面用アイコン |
| public/.nojekyll | GitHub Pagesの静的配信設定 |
| setup/supabase.sql | DBテーブル・RLS・CAS・過去10版の履歴保存 |
| setup/legacy-v1.8.html | 変更前のHTML（元コードの保全用。実データは含まない） |
| setup/test-report.txt | 実装・検証結果と制約 |

## 2. 旧版データを保存（最重要）

1. 実際に使っているVer.1.8を開き、画面右上の「バックアップ」を押す。
2. `study-portal-backup.json` をPCのフォルダなどに保存し、別の場所にも複製する。各端末で異なる記録があるなら端末ごとに別名でバックアップする。
3. Ver.1.8のHTMLとJSONは削除しない。旧版ファイルを別のブラウザやフォルダから開くと保存先が異なる場合がある。端末内のlocalStorageはURLのオリジン（プロトコル・ホスト・ポート）単位で異なり、新しいHTTPSサイトから旧ファイルの保存領域を直接読み出すことはできない。JSON移行が最も確実。
4. ZIPを展開する。`public` と `setup` を区別する。

## 3. Supabase初期設定（PC推奨）

1. https://supabase.com/dashboard を開き、アカウントを作る。New projectを選ぶ。
2. プロジェクト名を例 `study-portal` とし、Freeプランの組織、利用可能なら日本に近いリージョン（Tokyo等）を選ぶ。強固なDBパスワードを設定する。DBパスワードはPortalのログイン用パスワードと別物。誰にも送らない。
3. プロジェクトの作成後、SQL Editor → New query。`setup/supabase.sql` をテキストエディタで開き、全選択・コピーして貼り付け、Runを押す。成功していることを確認する。エラーなら途中で止め、表示されたエラーを確認する。SQLはトランザクションで作成し、再実行しても既存データを削除しない。Table Editorに `study_portal_state` と `study_portal_history` が存在することを確認。
4. Authentication → Users → Add user → Create new user（名称が違う場合はユーザーを直接作成する機能）。自分のメールアドレスと強固なログイン用パスワードを指定し、管理者としてメール確認済みに設定（Auto Confirm User等）。通常の登録フォームは実装していない。利用者は管理画面で作成する。
5. 個人利用の場合、AuthenticationのSign In / Providersまたは設定で新規ユーザー登録（Allow new users to sign up等）を無効にし、Email/password認証は有効のままにする。これで勝手な登録を防ぐ。管理者で作成した利用者だけがログインする。
6. Project Settings → API Keys（またはConnect/API）で **Project URL**（`https://xxxxx.supabase.co`）と **Publishable key**（`sb_publishable_...`、旧方式ではanon key）を控える。**secret key、service_role key、DBパスワードは絶対にPortalに入力しない。** Publishable keyは公開クライアント用。利用者データを守るのはログインJWT＋RLS。
7. Authentication → URL ConfigurationのSite URLに、次節で得るHTTPSサイトURLを設定することを推奨。今回はメール・パスワード認証だけなのでOAuthリダイレクトは不要。

公式資料： https://supabase.com/docs/guides/auth/passwords ／ https://supabase.com/docs/guides/auth/general-configuration ／ https://supabase.com/docs/guides/getting-started/api-keys ／ https://supabase.com/docs/guides/database/postgres/row-level-security

## 4. GitHub Pagesで無料公開

1. https://github.com/ にアクセスし、アカウントを作成。New repositoryを押す。例：`study-portal`。FreeでPagesを利用する場合はPublicを選択。**公開するのはプログラムだけ**。バックアップJSON、パスワード、個人の学習記録をアップロードしない。
2. リポジトリの画面から Add file → Upload files（空のリポジトリなら uploading an existing file）。ZIPを展開して、**publicフォルダの中身7ファイル**をリポジトリのルートにアップロードする。`public` フォルダ自体やZIPをアップロードするのではなく、`index.html` がルートにあることを確認。`.nojekyll` が表示されない環境ならAdd file → Create new fileで `.nojekyll` を作成してもよい。Commit changes。
3. Settings → Pages → Build and deployment → Source「Deploy from a branch」→ Branch「main」→ 「/(root)」→ Save。Pagesに表示された公開URLを開く（例 `https://<あなたのGitHubユーザー名>.github.io/study-portal/`）。URLは例であり、この納品時点ではまだ発行されていない。
4. HTTPSが有効であることを確認し、Enforce HTTPSが選択可能ならオン。公開ページにVer.2.0と「クラウド同期」が表示されることを確認する。
5. 更新するときは同じリポジトリ・同じURLにpublicファイルを置き換える。URLを変えると端末内保存が別領域になる。Service WorkerのCACHE名も版ごとに変更する。

公式： https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site ／ https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## 5. 最初のログインと既存データの移行

1. PCで公開したHTTPS URLを開く。「設定・ログイン」→ Project URLとPublishable keyを貼り付け→「接続設定を保存」。Authenticationで作成したメール・パスワードを入力してログイン。
2. 「同期済み」を確認。最初は空のアカウントデータが作成される。別端末で既に記録がある場合はクラウドから取得する。
3. 右上「復元」で旧版のバックアップJSONを選ぶ。ログイン中は既存クラウド記録と項目別に統合する。両方で異なる内容は競合画面で選択する。復元前の記録と移行JSONは端末の退避バックアップに保存する。
4. 同じオリジンに旧版localStorageが残る場合は、「この端末の旧版／ゲスト記録を統合」を使うこともできる。別URL・別ブラウザ・SafariとPWAで保存領域が異なる場合はJSONで移行する。
5. 旧版で保存していたChatGPT解説リンク、メモ、プロンプト、理解度、正誤記録、テーマ、お気に入りを確認し、再度バックアップする。

※ 同じアカウントを使う複数の端末で順番に復元すれば、独立した旧版記録を統合できる。初回移行は「共通の初期値」を基準に比較するため、設定や同一問題の内容が異なれば手動選択が必要。過去の意図的な削除を旧版ファイルから自動判別することはできない。ログイン中に何度も古いJSONを復元しないこと。

## 6. iPhone・iPadでアプリ化

1. SafariでPCと同じHTTPS URLを開く。共有メニュー →「ホーム画面に追加」。表示されたら「Webアプリとして開く」をオン →「追加」。
2. ホーム画面のStudy Portalアイコンから開く。初回はネット接続が必要。アプリ内の「設定・ログイン」に同じProject URL・Publishable keyを入力し、同じメール・パスワードでログインする（Safariとホーム画面アプリで保存領域が分かれる場合がある）。
3. 「同期済み」になるとPCのデータが表示される。iPadも同様。PCはブラウザから同じURLを利用でき、対応ブラウザならインストール機能も利用可能。
4. PWAのオフライン利用には一度オンラインで全ファイルを読み込んでおく。ホーム画面アプリを起動し、機内モードにして再起動できるか確認する。

公式： https://support.apple.com/ja-jp/guide/iphone/iphea86e5236/ios ／ https://support.apple.com/ja-jp/guide/ipad/ipad8f1f7a29/ipados

## 7. 同期・競合・保存の仕組み

```
 PC端末保存 ── HTTPS ─┐
 iPhone端末保存 ─ HTTPS ├── Supabase Auth → PostgreSQL (RLS, revision)
 iPad端末保存 ── HTTPS ┘                 └── 直前10版の履歴
```

- 保存操作は端末内に先に記録。オンラインであれば約1.2秒後に送信、アプリ表示中は20秒間隔で取得し、起動・再接続・画面復帰・手動操作でも同期する。通信が遅い場合や未保存の入力・競合がある場合は待機する。閉じたアプリのバックグラウンド常時同期は保証しない。
- 端末が保存している「前回同期済みのスナップショット」と端末の現在値、クラウドの現在値を比較。異なる問題や異なる項目の変更は原則自動統合。同一項目の異なる変更は競合として自動保存を停止する。配列（お気に入り、解答履歴、登録リンクの配列など）は一部を除き一単位として競合判定し、誤った自動統合や削除復活を避ける。最近の学習は重複なしで最大15件に統合する。現在選択中の問題（画面カーソル）は端末別。テーマ、原本、モード等の実際に保存された設定は同期対象。
- サーバー側のrevision一致条件（CAS）で古い内容の無条件上書きを防ぐ。同時に書き込まれた場合は再取得・再計算。同一アカウントの直前10版を履歴テーブルに保持。
- 競合時は両方の内容を画面で比較し、「この端末」または「クラウド」を各項目で選択して確定する。別途両方のJSONを出力できる。競合・移行の前の退避データも保存する。容量不足時には退避できない場合があるのでダウンロードしてから操作する。
- 「同期済み」はクラウドの取得または保存が成功したことを意味する。オフライン・通信エラー・競合は別表示。ログアウトしても未送信のアカウントデータを端末に残す。再度同じアカウントでログインして同期する。ブラウザの複数タブは避ける。同じ保存領域を他タブが更新した場合は同期を停止する。
- 通信エラーは自動再試行。認証期限切れはログアウト・再ログイン。Freeプロジェクト停止時は管理画面で再開。同期ボタンが無効の場合は入力を保存・競合を解消する。
- `study_portal_state` は利用者ごとの現在値、`study_portal_history` は直前10版。管理者はTable Editorで履歴を確認できる。クラウドの履歴から復元する専用UIは未実装。復元は履歴payloadをJSONに取り出し、通常バックアップのsel（選択情報）を付加して、アプリの復元機能で慎重に統合する。DBの直接編集はCAS整合性を壊すため避ける。

## 8. 導入後の実機受入テスト

| テスト | 確認方法 |
|---|---|
| PC→iPhone | PCで問題メモ・ChatGPT URL・科目プロンプトを保存し、iPhoneで「今すぐ同期」。一致するか確認 |
| iPhone→PC | iPhoneでテーマ・お気に入り・自力正誤を変更し、PCで同期。一致を確認 |
| iPad | 同じアカウントで起動し、記録と設定が表示されることを確認 |
| オフライン | iPhoneを機内モードにしメモ保存、アプリを閉じて再起動。再接続後にPCへ反映するか確認 |
| 非競合 | 同じ基準から、一方は問1、他方は問2を編集。再接続して両方残ることを確認 |
| 競合 | 同じメモを別々に編集。競合表示、両方の退避、選択後の同期を確認 |
| アカウント分離 | 管理者でテスト利用者を別に作成。元の記録が見えないことを確認（RLSも確認） |
| JSON復元 | 旧版のコピーで試し、元データと設定が保持されることを確認 |
| PWA | ホーム画面アイコン・HTTPS・オフライン再起動を確認 |

## 9. 制限と安全上の注意

- 本物のSupabaseプロジェクトへの接続・SQL実行、GitHub Pagesへの公開、実機iOS/iPadOSでのPWA動作は未実施。模擬RESTと独立したChromium環境によるテスト結果は `setup/test-report.txt` を参照。ここでいう実装は実際のSupabase REST/Authを呼ぶコードとDB定義を提供することを意味する。自分のサービス設定が必要。
- パスワードは保存しないが、セッションのアクセストークン・リフレッシュトークンおよびアカウント別学習データはブラウザ内のlocalStorageに保存する。端末内で暗号化していない。共有PCや公共端末では使用しない。ログアウトはアカウントデータを画面から切り離すが、端末から完全消去する操作ではない。紛失時はSupabase側でセッション無効化等を検討する。
- Supabase RLSは利用者ごとの閲覧・更新を制限。管理者はDBを閲覧できる。パスワード再設定やMFAの専用画面は未実装。パスワードを忘れた場合は管理者のAuthentication管理手順で対処する。認証プロバイダーと公開ホストの仕様・料金は変更され得る。
- アプリのPWAキャッシュは本体ファイルのみ。過去問PDF、外部サイト、ChatGPT会話本文は保存しない。ChatGPT解説URLと手動保存したプロンプトを同期する。ChatGPT会話の直接自動取得や毎日0時の自動更新は未実装。
- 保存済みの内容のみ同期。入力中の未保存内容を同期しない。端末の選択中の問題とUIの展開状態、接続情報・認証セッションは各端末専用。
- 同期は4 MiB以下のJSONを対象とする。ブラウザのlocalStorage容量は環境差があり、現在値と前回同期済み値、退避データを保存するため実用上はより小さくなる。大容量データは分割型DB＋IndexedDBへの移行が必要。PWAの保存領域はOSにより消去される場合もある。「端末保存の保護を要求」はブラウザ依存で、永続保証はない。重要なデータは定期的にJSONバックアップを保存する。
- SQLは利用者本人の行を保護し、アプリの書き込みはCAS関数を使用。悪意のある本人やDB管理者による直接操作、クラウドプロバイダー障害、端末故障、XSS等まで完全に防ぐことはできない。個人利用のための保守可能な構成であり、企業向けセキュリティ監査は未実施。


---

### 2.0 原資料：Study_Portal_Ver2_導入ガイド.md

出典ファイル：`Study_Portal_Ver2_導入ガイド.md`

# 技術資格 Study Portal Ver.2.0 — 導入ガイド

## 1. 構成と費用

Ver.1.8のHTMLをベースに17資格区分・73科目・4テーマ・全解説モード・既存の学習記録機能を保持し、Supabase Auth＋PostgreSQL REST APIによる実同期を追加しました。サーバー側でリビジョン照合（CAS）を行います。GitHub Pagesで静的ファイルをHTTPS公開するため、専用サーバー・OpenAI API・有料ドメインは不要です。Supabase FreeとGitHub Freeの公開リポジトリを使い、各無料枠内なら月額0円。Supabase Freeは500 MBのDB枠、低活動が約1週間続くと一時停止の可能性があります。料金条件は https://supabase.com/pricing と https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https を確認してください。

| ファイル | 内容 |
|---|---|
| public/index.html | Portal本体（Ver.1.8の内容を拡張） |
| public/cloud.js | ログイン・データ同期・競合・移行処理 |
| public/manifest.webmanifest | PWA定義 |
| public/sw.js | オフライン用アプリキャッシュ |
| public/icon-192.png、icon-512.png | ホーム画面用アイコン |
| public/.nojekyll | GitHub Pagesの静的配信設定 |
| setup/supabase.sql | DBテーブル・RLS・CAS・過去10版の履歴保存 |
| setup/legacy-v1.8.html | 変更前のHTML（元コードの保全用。実データは含まない） |
| setup/test-report.txt | 実装・検証結果と制約 |

## 2. 旧版データを保存（最重要）

1. 実際に使っているVer.1.8を開き、画面右上の「バックアップ」を押す。
2. `study-portal-backup.json` をPCのフォルダなどに保存し、別の場所にも複製する。各端末で異なる記録があるなら端末ごとに別名でバックアップする。
3. Ver.1.8のHTMLとJSONは削除しない。旧版ファイルを別のブラウザやフォルダから開くと保存先が異なる場合がある。端末内のlocalStorageはURLのオリジン（プロトコル・ホスト・ポート）単位で異なり、新しいHTTPSサイトから旧ファイルの保存領域を直接読み出すことはできない。JSON移行が最も確実。
4. ZIPを展開する。`public` と `setup` を区別する。

## 3. Supabase初期設定（PC推奨）

1. https://supabase.com/dashboard を開き、アカウントを作る。New projectを選ぶ。
2. プロジェクト名を例 `study-portal` とし、Freeプランの組織、利用可能なら日本に近いリージョン（Tokyo等）を選ぶ。強固なDBパスワードを設定する。DBパスワードはPortalのログイン用パスワードと別物。誰にも送らない。
3. プロジェクトの作成後、SQL Editor → New query。`setup/supabase.sql` をテキストエディタで開き、全選択・コピーして貼り付け、Runを押す。成功していることを確認する。エラーなら途中で止め、表示されたエラーを確認する。SQLはトランザクションで作成し、再実行しても既存データを削除しない。Table Editorに `study_portal_state` と `study_portal_history` が存在することを確認。
4. Authentication → Users → Add user → Create new user（名称が違う場合はユーザーを直接作成する機能）。自分のメールアドレスと強固なログイン用パスワードを指定し、管理者としてメール確認済みに設定（Auto Confirm User等）。通常の登録フォームは実装していない。利用者は管理画面で作成する。
5. 個人利用の場合、AuthenticationのSign In / Providersまたは設定で新規ユーザー登録（Allow new users to sign up等）を無効にし、Email/password認証は有効のままにする。これで勝手な登録を防ぐ。管理者で作成した利用者だけがログインする。
6. Project Settings → API Keys（またはConnect/API）で **Project URL**（`https://xxxxx.supabase.co`）と **Publishable key**（`sb_publishable_...`、旧方式ではanon key）を控える。**secret key、service_role key、DBパスワードは絶対にPortalに入力しない。** Publishable keyは公開クライアント用。利用者データを守るのはログインJWT＋RLS。
7. Authentication → URL ConfigurationのSite URLに、次節で得るHTTPSサイトURLを設定することを推奨。今回はメール・パスワード認証だけなのでOAuthリダイレクトは不要。

公式資料： https://supabase.com/docs/guides/auth/passwords ／ https://supabase.com/docs/guides/auth/general-configuration ／ https://supabase.com/docs/guides/getting-started/api-keys ／ https://supabase.com/docs/guides/database/postgres/row-level-security

## 4. GitHub Pagesで無料公開

1. https://github.com/ にアクセスし、アカウントを作成。New repositoryを押す。例：`study-portal`。FreeでPagesを利用する場合はPublicを選択。**公開するのはプログラムだけ**。バックアップJSON、パスワード、個人の学習記録をアップロードしない。
2. リポジトリの画面から Add file → Upload files（空のリポジトリなら uploading an existing file）。ZIPを展開して、**publicフォルダの中身7ファイル**をリポジトリのルートにアップロードする。`public` フォルダ自体やZIPをアップロードするのではなく、`index.html` がルートにあることを確認。`.nojekyll` が表示されない環境ならAdd file → Create new fileで `.nojekyll` を作成してもよい。Commit changes。
3. Settings → Pages → Build and deployment → Source「Deploy from a branch」→ Branch「main」→ 「/(root)」→ Save。Pagesに表示された公開URLを開く（例 `https://<あなたのGitHubユーザー名>.github.io/study-portal/`）。URLは例であり、この納品時点ではまだ発行されていない。
4. HTTPSが有効であることを確認し、Enforce HTTPSが選択可能ならオン。公開ページにVer.2.0と「クラウド同期」が表示されることを確認する。
5. 更新するときは同じリポジトリ・同じURLにpublicファイルを置き換える。URLを変えると端末内保存が別領域になる。Service WorkerのCACHE名も版ごとに変更する。

公式： https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site ／ https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## 5. 最初のログインと既存データの移行

1. PCで公開したHTTPS URLを開く。「設定・ログイン」→ Project URLとPublishable keyを貼り付け→「接続設定を保存」。Authenticationで作成したメール・パスワードを入力してログイン。
2. 「同期済み」を確認。最初は空のアカウントデータが作成される。別端末で既に記録がある場合はクラウドから取得する。
3. 右上「復元」で旧版のバックアップJSONを選ぶ。ログイン中は既存クラウド記録と項目別に統合する。両方で異なる内容は競合画面で選択する。復元前の記録と移行JSONは端末の退避バックアップに保存する。
4. 同じオリジンに旧版localStorageが残る場合は、「この端末の旧版／ゲスト記録を統合」を使うこともできる。別URL・別ブラウザ・SafariとPWAで保存領域が異なる場合はJSONで移行する。
5. 旧版で保存していたChatGPT解説リンク、メモ、プロンプト、理解度、正誤記録、テーマ、お気に入りを確認し、再度バックアップする。

※ 同じアカウントを使う複数の端末で順番に復元すれば、独立した旧版記録を統合できる。初回移行は「共通の初期値」を基準に比較するため、設定や同一問題の内容が異なれば手動選択が必要。過去の意図的な削除を旧版ファイルから自動判別することはできない。ログイン中に何度も古いJSONを復元しないこと。

## 6. iPhone・iPadでアプリ化

1. SafariでPCと同じHTTPS URLを開く。共有メニュー →「ホーム画面に追加」。表示されたら「Webアプリとして開く」をオン →「追加」。
2. ホーム画面のStudy Portalアイコンから開く。初回はネット接続が必要。アプリ内の「設定・ログイン」に同じProject URL・Publishable keyを入力し、同じメール・パスワードでログインする（Safariとホーム画面アプリで保存領域が分かれる場合がある）。
3. 「同期済み」になるとPCのデータが表示される。iPadも同様。PCはブラウザから同じURLを利用でき、対応ブラウザならインストール機能も利用可能。
4. PWAのオフライン利用には一度オンラインで全ファイルを読み込んでおく。ホーム画面アプリを起動し、機内モードにして再起動できるか確認する。

公式： https://support.apple.com/ja-jp/guide/iphone/iphea86e5236/ios ／ https://support.apple.com/ja-jp/guide/ipad/ipad8f1f7a29/ipados

## 7. 同期・競合・保存の仕組み

```
 PC端末保存 ── HTTPS ─┐
 iPhone端末保存 ─ HTTPS ├── Supabase Auth → PostgreSQL (RLS, revision)
 iPad端末保存 ── HTTPS ┘                 └── 直前10版の履歴
```

- 保存操作は端末内に先に記録。オンラインであれば約1.2秒後に送信、アプリ表示中は20秒間隔で取得し、起動・再接続・画面復帰・手動操作でも同期する。通信が遅い場合や未保存の入力・競合がある場合は待機する。閉じたアプリのバックグラウンド常時同期は保証しない。
- 端末が保存している「前回同期済みのスナップショット」と端末の現在値、クラウドの現在値を比較。異なる問題や異なる項目の変更は原則自動統合。同一項目の異なる変更は競合として自動保存を停止する。配列（お気に入り、解答履歴、登録リンクの配列など）は一部を除き一単位として競合判定し、誤った自動統合や削除復活を避ける。最近の学習は重複なしで最大15件に統合する。現在選択中の問題（画面カーソル）は端末別。テーマ、原本、モード等の実際に保存された設定は同期対象。
- サーバー側のrevision一致条件（CAS）で古い内容の無条件上書きを防ぐ。同時に書き込まれた場合は再取得・再計算。同一アカウントの直前10版を履歴テーブルに保持。
- 競合時は両方の内容を画面で比較し、「この端末」または「クラウド」を各項目で選択して確定する。別途両方のJSONを出力できる。競合・移行の前の退避データも保存する。容量不足時には退避できない場合があるのでダウンロードしてから操作する。
- 「同期済み」はクラウドの取得または保存が成功したことを意味する。オフライン・通信エラー・競合は別表示。ログアウトしても未送信のアカウントデータを端末に残す。再度同じアカウントでログインして同期する。ブラウザの複数タブは避ける。同じ保存領域を他タブが更新した場合は同期を停止する。
- 通信エラーは自動再試行。認証期限切れはログアウト・再ログイン。Freeプロジェクト停止時は管理画面で再開。同期ボタンが無効の場合は入力を保存・競合を解消する。
- `study_portal_state` は利用者ごとの現在値、`study_portal_history` は直前10版。管理者はTable Editorで履歴を確認できる。クラウドの履歴から復元する専用UIは未実装。復元は履歴payloadをJSONに取り出し、通常バックアップのsel（選択情報）を付加して、アプリの復元機能で慎重に統合する。DBの直接編集はCAS整合性を壊すため避ける。

## 8. 導入後の実機受入テスト

| テスト | 確認方法 |
|---|---|
| PC→iPhone | PCで問題メモ・ChatGPT URL・科目プロンプトを保存し、iPhoneで「今すぐ同期」。一致するか確認 |
| iPhone→PC | iPhoneでテーマ・お気に入り・自力正誤を変更し、PCで同期。一致を確認 |
| iPad | 同じアカウントで起動し、記録と設定が表示されることを確認 |
| オフライン | iPhoneを機内モードにしメモ保存、アプリを閉じて再起動。再接続後にPCへ反映するか確認 |
| 非競合 | 同じ基準から、一方は問1、他方は問2を編集。再接続して両方残ることを確認 |
| 競合 | 同じメモを別々に編集。競合表示、両方の退避、選択後の同期を確認 |
| アカウント分離 | 管理者でテスト利用者を別に作成。元の記録が見えないことを確認（RLSも確認） |
| JSON復元 | 旧版のコピーで試し、元データと設定が保持されることを確認 |
| PWA | ホーム画面アイコン・HTTPS・オフライン再起動を確認 |

## 9. 制限と安全上の注意

- 本物のSupabaseプロジェクトへの接続・SQL実行、GitHub Pagesへの公開、実機iOS/iPadOSでのPWA動作は未実施。模擬RESTと独立したChromium環境によるテスト結果は `setup/test-report.txt` を参照。ここでいう実装は実際のSupabase REST/Authを呼ぶコードとDB定義を提供することを意味する。自分のサービス設定が必要。
- パスワードは保存しないが、セッションのアクセストークン・リフレッシュトークンおよびアカウント別学習データはブラウザ内のlocalStorageに保存する。端末内で暗号化していない。共有PCや公共端末では使用しない。ログアウトはアカウントデータを画面から切り離すが、端末から完全消去する操作ではない。紛失時はSupabase側でセッション無効化等を検討する。
- Supabase RLSは利用者ごとの閲覧・更新を制限。管理者はDBを閲覧できる。パスワード再設定やMFAの専用画面は未実装。パスワードを忘れた場合は管理者のAuthentication管理手順で対処する。認証プロバイダーと公開ホストの仕様・料金は変更され得る。
- アプリのPWAキャッシュは本体ファイルのみ。過去問PDF、外部サイト、ChatGPT会話本文は保存しない。ChatGPT解説URLと手動保存したプロンプトを同期する。ChatGPT会話の直接自動取得や毎日0時の自動更新は未実装。
- 保存済みの内容のみ同期。入力中の未保存内容を同期しない。端末の選択中の問題とUIの展開状態、接続情報・認証セッションは各端末専用。
- 同期は4 MiB以下のJSONを対象とする。ブラウザのlocalStorage容量は環境差があり、現在値と前回同期済み値、退避データを保存するため実用上はより小さくなる。大容量データは分割型DB＋IndexedDBへの移行が必要。PWAの保存領域はOSにより消去される場合もある。「端末保存の保護を要求」はブラウザ依存で、永続保証はない。重要なデータは定期的にJSONバックアップを保存する。
- SQLは利用者本人の行を保護し、アプリの書き込みはCAS関数を使用。悪意のある本人やDB管理者による直接操作、クラウドプロバイダー障害、端末故障、XSS等まで完全に防ぐことはできない。個人利用のための保守可能な構成であり、企業向けセキュリティ監査は未実施。


---

### 2.1 原資料：README.md

出典ファイル：`Study_Portal_Ver2.1.zip`

# 技術資格 Study Portal Ver.2.1 — 導入ガイド

## Ver.2.0からの更新

全科目・全モード共通の発展欄「この論点を極めた先の世界」を追加しました。科目別プロンプト原本、保存済み解説・プロンプト、クラウド同期処理、データ形式、DB設定は変更していません。新規生成するプロンプトにのみ適用します。

既にVer.2.0を公開済みの場合は、まずJSONバックアップを保存してから、同じ公開URL・同じリポジトリの `index.html` と `sw.js` を今回のファイルに置き換えてください。Supabaseの再設定やSQLの再実行は不要です。公開後、オンラインでページを再読み込みし、v2.1の表示と生成プロンプト末尾を確認してください。PWAのキャッシュが残る場合は、閉じて再度起動してください。別URLへの移行やストレージの消去は不要です。

## 1. 構成と費用

Ver.1.8のHTMLをベースに17資格区分・73科目・4テーマ・全解説モード・既存の学習記録機能を保持し、Supabase Auth＋PostgreSQL REST APIによる実同期を追加しました。サーバー側でリビジョン照合（CAS）を行います。GitHub Pagesで静的ファイルをHTTPS公開するため、専用サーバー・OpenAI API・有料ドメインは不要です。Supabase FreeとGitHub Freeの公開リポジトリを使い、各無料枠内なら月額0円。Supabase Freeは500 MBのDB枠、低活動が約1週間続くと一時停止の可能性があります。料金条件は https://supabase.com/pricing と https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https を確認してください。

| ファイル | 内容 |
|---|---|
| public/index.html | Portal本体（Ver.1.8の内容を拡張） |
| public/cloud.js | ログイン・データ同期・競合・移行処理 |
| public/manifest.webmanifest | PWA定義 |
| public/sw.js | オフライン用アプリキャッシュ |
| public/icon-192.png、icon-512.png | ホーム画面用アイコン |
| public/.nojekyll | GitHub Pagesの静的配信設定 |
| setup/supabase.sql | DBテーブル・RLS・CAS・過去10版の履歴保存 |
| setup/legacy-v1.8.html | 変更前のHTML（元コードの保全用。実データは含まない） |
| setup/test-report.txt | 実装・検証結果と制約 |

## 2. 旧版データを保存（最重要）

1. 実際に使っているVer.1.8を開き、画面右上の「バックアップ」を押す。
2. `study-portal-backup.json` をPCのフォルダなどに保存し、別の場所にも複製する。各端末で異なる記録があるなら端末ごとに別名でバックアップする。
3. Ver.1.8のHTMLとJSONは削除しない。旧版ファイルを別のブラウザやフォルダから開くと保存先が異なる場合がある。端末内のlocalStorageはURLのオリジン（プロトコル・ホスト・ポート）単位で異なり、新しいHTTPSサイトから旧ファイルの保存領域を直接読み出すことはできない。JSON移行が最も確実。
4. ZIPを展開する。`public` と `setup` を区別する。

## 3. Supabase初期設定（PC推奨）

1. https://supabase.com/dashboard を開き、アカウントを作る。New projectを選ぶ。
2. プロジェクト名を例 `study-portal` とし、Freeプランの組織、利用可能なら日本に近いリージョン（Tokyo等）を選ぶ。強固なDBパスワードを設定する。DBパスワードはPortalのログイン用パスワードと別物。誰にも送らない。
3. プロジェクトの作成後、SQL Editor → New query。`setup/supabase.sql` をテキストエディタで開き、全選択・コピーして貼り付け、Runを押す。成功していることを確認する。エラーなら途中で止め、表示されたエラーを確認する。SQLはトランザクションで作成し、再実行しても既存データを削除しない。Table Editorに `study_portal_state` と `study_portal_history` が存在することを確認。
4. Authentication → Users → Add user → Create new user（名称が違う場合はユーザーを直接作成する機能）。自分のメールアドレスと強固なログイン用パスワードを指定し、管理者としてメール確認済みに設定（Auto Confirm User等）。通常の登録フォームは実装していない。利用者は管理画面で作成する。
5. 個人利用の場合、AuthenticationのSign In / Providersまたは設定で新規ユーザー登録（Allow new users to sign up等）を無効にし、Email/password認証は有効のままにする。これで勝手な登録を防ぐ。管理者で作成した利用者だけがログインする。
6. Project Settings → API Keys（またはConnect/API）で **Project URL**（`https://xxxxx.supabase.co`）と **Publishable key**（`sb_publishable_...`、旧方式ではanon key）を控える。**secret key、service_role key、DBパスワードは絶対にPortalに入力しない。** Publishable keyは公開クライアント用。利用者データを守るのはログインJWT＋RLS。
7. Authentication → URL ConfigurationのSite URLに、次節で得るHTTPSサイトURLを設定することを推奨。今回はメール・パスワード認証だけなのでOAuthリダイレクトは不要。

公式資料： https://supabase.com/docs/guides/auth/passwords ／ https://supabase.com/docs/guides/auth/general-configuration ／ https://supabase.com/docs/guides/getting-started/api-keys ／ https://supabase.com/docs/guides/database/postgres/row-level-security

## 4. GitHub Pagesで無料公開

1. https://github.com/ にアクセスし、アカウントを作成。New repositoryを押す。例：`study-portal`。FreeでPagesを利用する場合はPublicを選択。**公開するのはプログラムだけ**。バックアップJSON、パスワード、個人の学習記録をアップロードしない。
2. リポジトリの画面から Add file → Upload files（空のリポジトリなら uploading an existing file）。ZIPを展開して、**publicフォルダの中身7ファイル**をリポジトリのルートにアップロードする。`public` フォルダ自体やZIPをアップロードするのではなく、`index.html` がルートにあることを確認。`.nojekyll` が表示されない環境ならAdd file → Create new fileで `.nojekyll` を作成してもよい。Commit changes。
3. Settings → Pages → Build and deployment → Source「Deploy from a branch」→ Branch「main」→ 「/(root)」→ Save。Pagesに表示された公開URLを開く（例 `https://<あなたのGitHubユーザー名>.github.io/study-portal/`）。URLは例であり、この納品時点ではまだ発行されていない。
4. HTTPSが有効であることを確認し、Enforce HTTPSが選択可能ならオン。公開ページにVer.2.1と「クラウド同期」が表示されることを確認する。
5. 更新するときは同じリポジトリ・同じURLにpublicファイルを置き換える。URLを変えると端末内保存が別領域になる。Service WorkerのCACHE名も版ごとに変更する。

公式： https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site ／ https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## 5. 最初のログインと既存データの移行

1. PCで公開したHTTPS URLを開く。「設定・ログイン」→ Project URLとPublishable keyを貼り付け→「接続設定を保存」。Authenticationで作成したメール・パスワードを入力してログイン。
2. 「同期済み」を確認。最初は空のアカウントデータが作成される。別端末で既に記録がある場合はクラウドから取得する。
3. 右上「復元」で旧版のバックアップJSONを選ぶ。ログイン中は既存クラウド記録と項目別に統合する。両方で異なる内容は競合画面で選択する。復元前の記録と移行JSONは端末の退避バックアップに保存する。
4. 同じオリジンに旧版localStorageが残る場合は、「この端末の旧版／ゲスト記録を統合」を使うこともできる。別URL・別ブラウザ・SafariとPWAで保存領域が異なる場合はJSONで移行する。
5. 旧版で保存していたChatGPT解説リンク、メモ、プロンプト、理解度、正誤記録、テーマ、お気に入りを確認し、再度バックアップする。

※ 同じアカウントを使う複数の端末で順番に復元すれば、独立した旧版記録を統合できる。初回移行は「共通の初期値」を基準に比較するため、設定や同一問題の内容が異なれば手動選択が必要。過去の意図的な削除を旧版ファイルから自動判別することはできない。ログイン中に何度も古いJSONを復元しないこと。

## 6. iPhone・iPadでアプリ化

1. SafariでPCと同じHTTPS URLを開く。共有メニュー →「ホーム画面に追加」。表示されたら「Webアプリとして開く」をオン →「追加」。
2. ホーム画面のStudy Portalアイコンから開く。初回はネット接続が必要。アプリ内の「設定・ログイン」に同じProject URL・Publishable keyを入力し、同じメール・パスワードでログインする（Safariとホーム画面アプリで保存領域が分かれる場合がある）。
3. 「同期済み」になるとPCのデータが表示される。iPadも同様。PCはブラウザから同じURLを利用でき、対応ブラウザならインストール機能も利用可能。
4. PWAのオフライン利用には一度オンラインで全ファイルを読み込んでおく。ホーム画面アプリを起動し、機内モードにして再起動できるか確認する。

公式： https://support.apple.com/ja-jp/guide/iphone/iphea86e5236/ios ／ https://support.apple.com/ja-jp/guide/ipad/ipad8f1f7a29/ipados

## 7. 同期・競合・保存の仕組み

```
 PC端末保存 ── HTTPS ─┐
 iPhone端末保存 ─ HTTPS ├── Supabase Auth → PostgreSQL (RLS, revision)
 iPad端末保存 ── HTTPS ┘                 └── 直前10版の履歴
```

- 保存操作は端末内に先に記録。オンラインであれば約1.2秒後に送信、アプリ表示中は20秒間隔で取得し、起動・再接続・画面復帰・手動操作でも同期する。通信が遅い場合や未保存の入力・競合がある場合は待機する。閉じたアプリのバックグラウンド常時同期は保証しない。
- 端末が保存している「前回同期済みのスナップショット」と端末の現在値、クラウドの現在値を比較。異なる問題や異なる項目の変更は原則自動統合。同一項目の異なる変更は競合として自動保存を停止する。配列（お気に入り、解答履歴、登録リンクの配列など）は一部を除き一単位として競合判定し、誤った自動統合や削除復活を避ける。最近の学習は重複なしで最大15件に統合する。現在選択中の問題（画面カーソル）は端末別。テーマ、原本、モード等の実際に保存された設定は同期対象。
- サーバー側のrevision一致条件（CAS）で古い内容の無条件上書きを防ぐ。同時に書き込まれた場合は再取得・再計算。同一アカウントの直前10版を履歴テーブルに保持。
- 競合時は両方の内容を画面で比較し、「この端末」または「クラウド」を各項目で選択して確定する。別途両方のJSONを出力できる。競合・移行の前の退避データも保存する。容量不足時には退避できない場合があるのでダウンロードしてから操作する。
- 「同期済み」はクラウドの取得または保存が成功したことを意味する。オフライン・通信エラー・競合は別表示。ログアウトしても未送信のアカウントデータを端末に残す。再度同じアカウントでログインして同期する。ブラウザの複数タブは避ける。同じ保存領域を他タブが更新した場合は同期を停止する。
- 通信エラーは自動再試行。認証期限切れはログアウト・再ログイン。Freeプロジェクト停止時は管理画面で再開。同期ボタンが無効の場合は入力を保存・競合を解消する。
- `study_portal_state` は利用者ごとの現在値、`study_portal_history` は直前10版。管理者はTable Editorで履歴を確認できる。クラウドの履歴から復元する専用UIは未実装。復元は履歴payloadをJSONに取り出し、通常バックアップのsel（選択情報）を付加して、アプリの復元機能で慎重に統合する。DBの直接編集はCAS整合性を壊すため避ける。

## 8. 導入後の実機受入テスト

| テスト | 確認方法 |
|---|---|
| PC→iPhone | PCで問題メモ・ChatGPT URL・科目プロンプトを保存し、iPhoneで「今すぐ同期」。一致するか確認 |
| iPhone→PC | iPhoneでテーマ・お気に入り・自力正誤を変更し、PCで同期。一致を確認 |
| iPad | 同じアカウントで起動し、記録と設定が表示されることを確認 |
| オフライン | iPhoneを機内モードにしメモ保存、アプリを閉じて再起動。再接続後にPCへ反映するか確認 |
| 非競合 | 同じ基準から、一方は問1、他方は問2を編集。再接続して両方残ることを確認 |
| 競合 | 同じメモを別々に編集。競合表示、両方の退避、選択後の同期を確認 |
| アカウント分離 | 管理者でテスト利用者を別に作成。元の記録が見えないことを確認（RLSも確認） |
| JSON復元 | 旧版のコピーで試し、元データと設定が保持されることを確認 |
| PWA | ホーム画面アイコン・HTTPS・オフライン再起動を確認 |

## 9. 制限と安全上の注意

- 本物のSupabaseプロジェクトへの接続・SQL実行、GitHub Pagesへの公開、実機iOS/iPadOSでのPWA動作は未実施。模擬RESTと独立したChromium環境によるテスト結果は `setup/test-report.txt` を参照。ここでいう実装は実際のSupabase REST/Authを呼ぶコードとDB定義を提供することを意味する。自分のサービス設定が必要。
- パスワードは保存しないが、セッションのアクセストークン・リフレッシュトークンおよびアカウント別学習データはブラウザ内のlocalStorageに保存する。端末内で暗号化していない。共有PCや公共端末では使用しない。ログアウトはアカウントデータを画面から切り離すが、端末から完全消去する操作ではない。紛失時はSupabase側でセッション無効化等を検討する。
- Supabase RLSは利用者ごとの閲覧・更新を制限。管理者はDBを閲覧できる。パスワード再設定やMFAの専用画面は未実装。パスワードを忘れた場合は管理者のAuthentication管理手順で対処する。認証プロバイダーと公開ホストの仕様・料金は変更され得る。
- アプリのPWAキャッシュは本体ファイルのみ。過去問PDF、外部サイト、ChatGPT会話本文は保存しない。ChatGPT解説URLと手動保存したプロンプトを同期する。ChatGPT会話の直接自動取得や毎日0時の自動更新は未実装。
- 保存済みの内容のみ同期。入力中の未保存内容を同期しない。端末の選択中の問題とUIの展開状態、接続情報・認証セッションは各端末専用。
- 同期は4 MiB以下のJSONを対象とする。ブラウザのlocalStorage容量は環境差があり、現在値と前回同期済み値、退避データを保存するため実用上はより小さくなる。大容量データは分割型DB＋IndexedDBへの移行が必要。PWAの保存領域はOSにより消去される場合もある。「端末保存の保護を要求」はブラウザ依存で、永続保証はない。重要なデータは定期的にJSONバックアップを保存する。
- SQLは利用者本人の行を保護し、アプリの書き込みはCAS関数を使用。悪意のある本人やDB管理者による直接操作、クラウドプロバイダー障害、端末故障、XSS等まで完全に防ぐことはできない。個人利用のための保守可能な構成であり、企業向けセキュリティ監査は未実施。


---

### 2.2 原資料：README.md

出典ファイル：`Study_Portal_Ver2.2.zip`

# 技術資格 Study Portal Ver.2.2 — 導入ガイド

## Ver.2.2への更新

全科目・全モード共通の発展欄「この論点を極めた先の世界」を追加しました。科目別プロンプト原本、保存済み解説・プロンプト、クラウド同期処理、データ形式、DB設定は変更していません。新規生成するプロンプトにのみ適用します。

既にVer.2.0／2.1を公開済みの場合は、全端末で同期を完了してJSONバックアップを保存してから、同じ公開URL・同じリポジトリの `index.html`、`cloud.js`、`sw.js` を今回のファイルに置き換えてください。Supabaseの再設定やSQLの再実行は不要です。公開後、オンラインでページを再読み込みし、v2.2の表示と推薦パネルを確認してください。全端末を新版に統一してください。PWAのキャッシュが残る場合は閉じて再度起動・再読み込みしてください。別URLへの移行やストレージの消去は不要です。

## 1. 構成と費用

Ver.1.8のHTMLをベースに17資格区分・73科目・4テーマ・全解説モード・既存の学習記録機能を保持し、Supabase Auth＋PostgreSQL REST APIによる実同期を追加しました。サーバー側でリビジョン照合（CAS）を行います。GitHub Pagesで静的ファイルをHTTPS公開するため、専用サーバー・OpenAI API・有料ドメインは不要です。Supabase FreeとGitHub Freeの公開リポジトリを使い、各無料枠内なら月額0円。Supabase Freeは500 MBのDB枠、低活動が約1週間続くと一時停止の可能性があります。料金条件は https://supabase.com/pricing と https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https を確認してください。

| ファイル | 内容 |
|---|---|
| public/index.html | Portal本体（Ver.1.8の内容を拡張） |
| public/cloud.js | ログイン・データ同期・競合・移行処理 |
| public/manifest.webmanifest | PWA定義 |
| public/sw.js | オフライン用アプリキャッシュ |
| public/icon-192.png、icon-512.png | ホーム画面用アイコン |
| public/.nojekyll | GitHub Pagesの静的配信設定 |
| setup/supabase.sql | DBテーブル・RLS・CAS・過去10版の履歴保存 |
| setup/legacy-v1.8.html | 変更前のHTML（元コードの保全用。実データは含まない） |
| setup/test-report.txt | 実装・検証結果と制約 |

## 2. 旧版データを保存（最重要）

1. 実際に使っているVer.1.8を開き、画面右上の「バックアップ」を押す。
2. `study-portal-backup.json` をPCのフォルダなどに保存し、別の場所にも複製する。各端末で異なる記録があるなら端末ごとに別名でバックアップする。
3. Ver.1.8のHTMLとJSONは削除しない。旧版ファイルを別のブラウザやフォルダから開くと保存先が異なる場合がある。端末内のlocalStorageはURLのオリジン（プロトコル・ホスト・ポート）単位で異なり、新しいHTTPSサイトから旧ファイルの保存領域を直接読み出すことはできない。JSON移行が最も確実。
4. ZIPを展開する。`public` と `setup` を区別する。

## 3. Supabase初期設定（PC推奨）

1. https://supabase.com/dashboard を開き、アカウントを作る。New projectを選ぶ。
2. プロジェクト名を例 `study-portal` とし、Freeプランの組織、利用可能なら日本に近いリージョン（Tokyo等）を選ぶ。強固なDBパスワードを設定する。DBパスワードはPortalのログイン用パスワードと別物。誰にも送らない。
3. プロジェクトの作成後、SQL Editor → New query。`setup/supabase.sql` をテキストエディタで開き、全選択・コピーして貼り付け、Runを押す。成功していることを確認する。エラーなら途中で止め、表示されたエラーを確認する。SQLはトランザクションで作成し、再実行しても既存データを削除しない。Table Editorに `study_portal_state` と `study_portal_history` が存在することを確認。
4. Authentication → Users → Add user → Create new user（名称が違う場合はユーザーを直接作成する機能）。自分のメールアドレスと強固なログイン用パスワードを指定し、管理者としてメール確認済みに設定（Auto Confirm User等）。通常の登録フォームは実装していない。利用者は管理画面で作成する。
5. 個人利用の場合、AuthenticationのSign In / Providersまたは設定で新規ユーザー登録（Allow new users to sign up等）を無効にし、Email/password認証は有効のままにする。これで勝手な登録を防ぐ。管理者で作成した利用者だけがログインする。
6. Project Settings → API Keys（またはConnect/API）で **Project URL**（`https://xxxxx.supabase.co`）と **Publishable key**（`sb_publishable_...`、旧方式ではanon key）を控える。**secret key、service_role key、DBパスワードは絶対にPortalに入力しない。** Publishable keyは公開クライアント用。利用者データを守るのはログインJWT＋RLS。
7. Authentication → URL ConfigurationのSite URLに、次節で得るHTTPSサイトURLを設定することを推奨。今回はメール・パスワード認証だけなのでOAuthリダイレクトは不要。

公式資料： https://supabase.com/docs/guides/auth/passwords ／ https://supabase.com/docs/guides/auth/general-configuration ／ https://supabase.com/docs/guides/getting-started/api-keys ／ https://supabase.com/docs/guides/database/postgres/row-level-security

## 4. GitHub Pagesで無料公開

1. https://github.com/ にアクセスし、アカウントを作成。New repositoryを押す。例：`study-portal`。FreeでPagesを利用する場合はPublicを選択。**公開するのはプログラムだけ**。バックアップJSON、パスワード、個人の学習記録をアップロードしない。
2. リポジトリの画面から Add file → Upload files（空のリポジトリなら uploading an existing file）。ZIPを展開して、**publicフォルダの中身7ファイル**をリポジトリのルートにアップロードする。`public` フォルダ自体やZIPをアップロードするのではなく、`index.html` がルートにあることを確認。`.nojekyll` が表示されない環境ならAdd file → Create new fileで `.nojekyll` を作成してもよい。Commit changes。
3. Settings → Pages → Build and deployment → Source「Deploy from a branch」→ Branch「main」→ 「/(root)」→ Save。Pagesに表示された公開URLを開く（例 `https://<あなたのGitHubユーザー名>.github.io/study-portal/`）。URLは例であり、この納品時点ではまだ発行されていない。
4. HTTPSが有効であることを確認し、Enforce HTTPSが選択可能ならオン。公開ページにVer.2.2と「クラウド同期」が表示されることを確認する。
5. 更新するときは同じリポジトリ・同じURLにpublicファイルを置き換える。URLを変えると端末内保存が別領域になる。Service WorkerのCACHE名も版ごとに変更する。

公式： https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site ／ https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## 5. 最初のログインと既存データの移行

1. PCで公開したHTTPS URLを開く。「設定・ログイン」→ Project URLとPublishable keyを貼り付け→「接続設定を保存」。Authenticationで作成したメール・パスワードを入力してログイン。
2. 「同期済み」を確認。最初は空のアカウントデータが作成される。別端末で既に記録がある場合はクラウドから取得する。
3. 右上「復元」で旧版のバックアップJSONを選ぶ。ログイン中は既存クラウド記録と項目別に統合する。両方で異なる内容は競合画面で選択する。復元前の記録と移行JSONは端末の退避バックアップに保存する。
4. 同じオリジンに旧版localStorageが残る場合は、「この端末の旧版／ゲスト記録を統合」を使うこともできる。別URL・別ブラウザ・SafariとPWAで保存領域が異なる場合はJSONで移行する。
5. 旧版で保存していたChatGPT解説リンク、メモ、プロンプト、理解度、正誤記録、テーマ、お気に入りを確認し、再度バックアップする。

※ 同じアカウントを使う複数の端末で順番に復元すれば、独立した旧版記録を統合できる。初回移行は「共通の初期値」を基準に比較するため、設定や同一問題の内容が異なれば手動選択が必要。過去の意図的な削除を旧版ファイルから自動判別することはできない。ログイン中に何度も古いJSONを復元しないこと。

## 6. iPhone・iPadでアプリ化

1. SafariでPCと同じHTTPS URLを開く。共有メニュー →「ホーム画面に追加」。表示されたら「Webアプリとして開く」をオン →「追加」。
2. ホーム画面のStudy Portalアイコンから開く。初回はネット接続が必要。アプリ内の「設定・ログイン」に同じProject URL・Publishable keyを入力し、同じメール・パスワードでログインする（Safariとホーム画面アプリで保存領域が分かれる場合がある）。
3. 「同期済み」になるとPCのデータが表示される。iPadも同様。PCはブラウザから同じURLを利用でき、対応ブラウザならインストール機能も利用可能。
4. PWAのオフライン利用には一度オンラインで全ファイルを読み込んでおく。ホーム画面アプリを起動し、機内モードにして再起動できるか確認する。

公式： https://support.apple.com/ja-jp/guide/iphone/iphea86e5236/ios ／ https://support.apple.com/ja-jp/guide/ipad/ipad8f1f7a29/ipados

## 7. 同期・競合・保存の仕組み

```
 PC端末保存 ── HTTPS ─┐
 iPhone端末保存 ─ HTTPS ├── Supabase Auth → PostgreSQL (RLS, revision)
 iPad端末保存 ── HTTPS ┘                 └── 直前10版の履歴
```

- 保存操作は端末内に先に記録。オンラインであれば約1.2秒後に送信、アプリ表示中は20秒間隔で取得し、起動・再接続・画面復帰・手動操作でも同期する。通信が遅い場合や未保存の入力・競合がある場合は待機する。閉じたアプリのバックグラウンド常時同期は保証しない。
- 端末が保存している「前回同期済みのスナップショット」と端末の現在値、クラウドの現在値を比較。異なる問題や異なる項目の変更は原則自動統合。同一項目の異なる変更は競合として自動保存を停止する。配列（お気に入り、解答履歴、登録リンクの配列など）は一部を除き一単位として競合判定し、誤った自動統合や削除復活を避ける。最近の学習は重複なしで最大15件に統合する。現在選択中の問題（画面カーソル）は端末別。テーマ、原本、モード等の実際に保存された設定は同期対象。
- サーバー側のrevision一致条件（CAS）で古い内容の無条件上書きを防ぐ。同時に書き込まれた場合は再取得・再計算。同一アカウントの直前10版を履歴テーブルに保持。
- 競合時は両方の内容を画面で比較し、「この端末」または「クラウド」を各項目で選択して確定する。別途両方のJSONを出力できる。競合・移行の前の退避データも保存する。容量不足時には退避できない場合があるのでダウンロードしてから操作する。
- 「同期済み」はクラウドの取得または保存が成功したことを意味する。オフライン・通信エラー・競合は別表示。ログアウトしても未送信のアカウントデータを端末に残す。再度同じアカウントでログインして同期する。ブラウザの複数タブは避ける。同じ保存領域を他タブが更新した場合は同期を停止する。
- 通信エラーは自動再試行。認証期限切れはログアウト・再ログイン。Freeプロジェクト停止時は管理画面で再開。同期ボタンが無効の場合は入力を保存・競合を解消する。
- `study_portal_state` は利用者ごとの現在値、`study_portal_history` は直前10版。管理者はTable Editorで履歴を確認できる。クラウドの履歴から復元する専用UIは未実装。復元は履歴payloadをJSONに取り出し、通常バックアップのsel（選択情報）を付加して、アプリの復元機能で慎重に統合する。DBの直接編集はCAS整合性を壊すため避ける。

## 8. 導入後の実機受入テスト

| テスト | 確認方法 |
|---|---|
| PC→iPhone | PCで問題メモ・ChatGPT URL・科目プロンプトを保存し、iPhoneで「今すぐ同期」。一致するか確認 |
| iPhone→PC | iPhoneでテーマ・お気に入り・自力正誤を変更し、PCで同期。一致を確認 |
| iPad | 同じアカウントで起動し、記録と設定が表示されることを確認 |
| オフライン | iPhoneを機内モードにしメモ保存、アプリを閉じて再起動。再接続後にPCへ反映するか確認 |
| 非競合 | 同じ基準から、一方は問1、他方は問2を編集。再接続して両方残ることを確認 |
| 競合 | 同じメモを別々に編集。競合表示、両方の退避、選択後の同期を確認 |
| アカウント分離 | 管理者でテスト利用者を別に作成。元の記録が見えないことを確認（RLSも確認） |
| JSON復元 | 旧版のコピーで試し、元データと設定が保持されることを確認 |
| PWA | ホーム画面アイコン・HTTPS・オフライン再起動を確認 |

## 9. 制限と安全上の注意

- 本物のSupabaseプロジェクトへの接続・SQL実行、GitHub Pagesへの公開、実機iOS/iPadOSでのPWA動作は未実施。模擬RESTと独立したChromium環境によるテスト結果は `setup/test-report.txt` を参照。ここでいう実装は実際のSupabase REST/Authを呼ぶコードとDB定義を提供することを意味する。自分のサービス設定が必要。
- パスワードは保存しないが、セッションのアクセストークン・リフレッシュトークンおよびアカウント別学習データはブラウザ内のlocalStorageに保存する。端末内で暗号化していない。共有PCや公共端末では使用しない。ログアウトはアカウントデータを画面から切り離すが、端末から完全消去する操作ではない。紛失時はSupabase側でセッション無効化等を検討する。
- Supabase RLSは利用者ごとの閲覧・更新を制限。管理者はDBを閲覧できる。パスワード再設定やMFAの専用画面は未実装。パスワードを忘れた場合は管理者のAuthentication管理手順で対処する。認証プロバイダーと公開ホストの仕様・料金は変更され得る。
- アプリのPWAキャッシュは本体ファイルのみ。過去問PDF、外部サイト、ChatGPT会話本文は保存しない。ChatGPT解説URLと手動保存したプロンプトを同期する。ChatGPT会話の直接自動取得や毎日0時の自動更新は未実装。
- 保存済みの内容のみ同期。入力中の未保存内容を同期しない。端末の選択中の問題とUIの展開状態、接続情報・認証セッションは各端末専用。
- 同期は4 MiB以下のJSONを対象とする。ブラウザのlocalStorage容量は環境差があり、現在値と前回同期済み値、退避データを保存するため実用上はより小さくなる。大容量データは分割型DB＋IndexedDBへの移行が必要。PWAの保存領域はOSにより消去される場合もある。「端末保存の保護を要求」はブラウザ依存で、永続保証はない。重要なデータは定期的にJSONバックアップを保存する。
- SQLは利用者本人の行を保護し、アプリの書き込みはCAS関数を使用。悪意のある本人やDB管理者による直接操作、クラウドプロバイダー障害、端末故障、XSS等まで完全に防ぐことはできない。個人利用のための保守可能な構成であり、企業向けセキュリティ監査は未実施。


## Ver.2.2：解説閲覧回数

登録した解説は閲覧記録0回から開始します。解説を開くボタンまたは通常リンクのクリック（中クリックを含む）で起動操作を1回記録します。別の方法で読んだ場合は「手動で閲覧 +1」、誤操作は「最新1回を取消」を使用します。問題ボタンに解説件数と閲覧合計を表示し、* は0回の解説があることを示します。全資格の保存済み解説の検索欄では0回／1回以上を絞り込めます。閲覧操作の記録であり、ChatGPTの表示成功・本文の読了・理解を検知する機能ではありません。旧版の履歴は推測で埋めません。URLを変更すると別URLとして集計し、旧URLの履歴は保存データに残ります。

閲覧記録は端末ごとに一意のイベントIDで保存し、別端末からの同時追加を既存の三者比較同期で統合します。JSONバックアップ・旧版復元にも含まれます。Ver.2.1からは public/index.html、cloud.js、sw.js の3ファイルを置き換えてください。Supabase SQLの再実行は不要です。更新前にJSONバックアップを取り、全端末で新版に更新してください。


## Ver.2.2：起動時のランダム推薦

- 起動・ページ再読み込みのたびに、現在の記録でChatGPT解説URLが登録されていない問題を選び、該当する資格・科目・年度・問番号のページを表示します。「別の問題をランダムに選ぶ」でも切り替え可能です。候補が複数あるとき直前の候補を除外します。まず資格を均等抽選し、次にその資格内の対象問題を均等抽選するため、問題数の多い資格に偏りにくくなります。
- 登録済みの解説は閲覧0回でも推薦から除外します。未閲覧は保存済み解説の0回フィルターから確認します。問題別の個別URLにChatGPT会話URLを保存した場合も除外します（資格全体用のChatGPT起動リンクは除外条件にしません）。
- 公開例のみの消防設備士特類、大問数が未確認のアクチュアリーの年度・科目は推薦対象外（公式PDFで確認した大問数を入力すれば対象に追加）。高圧ガス甲種機械は既存の解説リンクがある2024・2025年度を対象。その他の年度制試験は原則2025年度以前、気象は既存登録回、SCは既存公開回を対象。既存カタログの年度・問数・リンクは全件の実在確認を保証しません。公式資料を確認してください。推薦対象外でも従来の手動選択は利用できます。
- ログイン中の起動時は端末キャッシュから選び、最初の同期後に登録済みと判明した場合は候補を更新します。利用者の操作開始後は自動で学習画面を切り替えません。オフライン時は端末内の記録を参照するため、別端末で未同期の登録が推薦される可能性があります。
- ChatGPTの全履歴を自動取得する機能ではありません。未登録は質問していないことの証明ではなく、Portalに解説リンクがないことを意味します。
- PWAを単に前面に戻しただけでページの再読み込みが発生しない場合は、学習中の問題を保持します。推薦ボタンで任意に変更できます。


---

### 2.3 原資料：README.md

出典ファイル：`Study_Portal_Ver2.3.zip`

# Study Portal Ver.2.3 — 手元PDF教材対応

## Windowsでの導入（おすすめ）
1. Ver.2.2を開き、バックアップJSONを保存する。古いフォルダは消さない。
2. `Study_Portal_Ver2.3_update.zip` の中身を新しいフォルダ（例：`F:\Study_Portal_Ver2.3_update`）へ展開する。
3. 下の9種類のPDF本体を `index.html` と同じフォルダに置き、指定のファイル名にする。元PDFは残す。拡張子の二重付与に注意。
4. `index.html` をChrome等で開き、旧版JSONを復元する。既存の資格・科目・メモ・解説URL・閲覧履歴・設定を確認する。
5. 対象資格を選び、「手元の過去問PDFを開く」を押す。必要ならPDFページを入力する。目次から年度・科目・問を探す。
6. 問題の画像をコピーして、生成プロンプトとともにChatGPTに添付する。ローカルパスだけではChatGPTはPDFを閲覧できない。

画像の教材はWindowsのショートカット（.lnk）です。ショートカットを新フォルダへ移動するだけではPDFをブラウザで開けません。右クリック→プロパティ→リンク先を確認し、PDF本体をコピーするか、付属の `教材コピー補助.ps1` をWindows PowerShellで実行してください。補助スクリプトは元のFドライブフォルダと新フォルダを検索し、一意に特定できたPDFを確認後にコピーします。上書き・削除はしません。複数候補・リンク切れは手動で解決してください。環境によってPowerShellの実行制限がある場合は無理に解除せず、手動でコピーしてください。Windows実機でのスクリプト実行は未検証です。

## PDFファイル名対応表（9件）
| 教材 | 保存するファイル名 |
|---|---|
| 1級管工事施工管理 第一次検定問題解説集 | `管工事1級_過去問.pdf` |
| 1級電気工事施工管理 第一次検定問題解説集 | `電気工事1級_過去問.pdf` |
| 1級電気通信工事施工管理 第一次検定問題解説集 | `電気通信工事1級_過去問.pdf` |
| 建築基準適合判定資格者の手引き | `建築基準適合判定資格者_過去問.pdf` |
| 高圧ガス製造保安責任者 甲種化学・機械 | `高圧ガス甲種化学機械_過去問.pdf` |
| 設備士試験問題 解答例集 | `空気調和衛生工学会設備士_過去問.pdf` |
| 第一級陸上無線技術士試験 | `第一級陸上無線技術士_過去問.pdf` |
| 電気通信主任技術者 伝送交換設備及び設備管理 | `電気通信主任技術者_伝送交換設備.pdf` |
| 電気通信主任技術者 電気通信システム | `電気通信主任技術者_電気通信システム.pdf` |

指定名への変更が面倒な場合は「教材フォルダを選択」で元ファイル名から関連付けます（PDF本体のみ、候補が複数なら個別選択）。この関連付けはページを開いている間だけ保持されます。同名のPDFをHTMLと同じフォルダに置く方法なら、次回から選択不要です。

## クラウド版・iPhone・iPad
公開済みのPortalでは、公開先の `index.html` と `sw.js` を置き換えてください。`cloud.js`、manifest、アイコンは従来のものを維持しています。個人のPDF、JSONバックアップ、ショートカット、補助スクリプトは公開リポジトリにアップロードしないでください。HTTPSサイトからPCのFドライブを直接開くことはできません。各端末で「この教材のPDFを選択」または対応ブラウザで「教材フォルダを選択」を利用します。PDFは端末にある必要があります。学習データのクラウド同期とPDFファイル自体の同期は別です。実クラウド、iPhone・iPadでの動作は未検証です。

## 新規資格区分（4区分・10科目）
- 一級建築基準適合判定資格者：考査A、考査B
- 空気調和・衛生工学会設備士（学会資格）：空調部門、衛生部門
- 電気通信主任技術者・伝送交換：電気通信システム、伝送交換設備及び設備管理、法規（法規は該当教材なしのためWeb参照）
- 高圧ガス・甲種化学：法令、保安管理技術、学識（記述式）
既存甲種機械、施工管理3区分、一陸技は既存ID・科目名を維持。全21区分83科目。新規資格は問題冊子で確認した大問数を入力でき、確認した年度・回次のみランダム推薦候補に加わる。教材本体未提供のため収録年度・問数・ページ対応は未確認。選択年度は記録用候補であり、収録を保証しない。

## 検証範囲
ChromiumのインラインHTML・模擬ストレージで21区分83科目の生成、PDF9種の関連付け表示、個別PDF選択、法規Webへの切替、以前登録したURLの保持、確認済み問数の登録・推薦、390px幅を確認。JavaScriptエラー0件。実際のfile://ナビゲーションは検証環境の制限で不可。PDF本体とWindows実機のリンク先は未確認。クラウドコード・SQLを変更せず、実クラウド再試験は未実施。

## 資格情報の参照先
- 国土交通省：https://www.mlit.go.jp/jutakukentiku/build/jutakukentiku_house_fr_000028.html
- 建築行政情報センター：https://www2.icba.or.jp/products/detail.php?product_id=614
- 空気調和・衛生工学会：https://www.shasej.org/setsubishiweb/setubishi.html
- 建築設備技術者協会：https://www.jabmee.or.jp/publication/
- 日本データ通信協会：https://www.dekyo.or.jp/shiken/chief/guide/287
- 高圧ガス保安協会：https://www.khk.or.jp/public_information/public_introduction/publications/new_publication.html


---

# 旧版のクラウド導入資料（参考）
# 技術資格 Study Portal Ver.2.2 — 導入ガイド

## Ver.2.2への更新

全科目・全モード共通の発展欄「この論点を極めた先の世界」を追加しました。科目別プロンプト原本、保存済み解説・プロンプト、クラウド同期処理、データ形式、DB設定は変更していません。新規生成するプロンプトにのみ適用します。

既にVer.2.0／2.1を公開済みの場合は、全端末で同期を完了してJSONバックアップを保存してから、同じ公開URL・同じリポジトリの `index.html`、`cloud.js`、`sw.js` を今回のファイルに置き換えてください。Supabaseの再設定やSQLの再実行は不要です。公開後、オンラインでページを再読み込みし、v2.2の表示と推薦パネルを確認してください。全端末を新版に統一してください。PWAのキャッシュが残る場合は閉じて再度起動・再読み込みしてください。別URLへの移行やストレージの消去は不要です。

## 1. 構成と費用

Ver.1.8のHTMLをベースに17資格区分・73科目・4テーマ・全解説モード・既存の学習記録機能を保持し、Supabase Auth＋PostgreSQL REST APIによる実同期を追加しました。サーバー側でリビジョン照合（CAS）を行います。GitHub Pagesで静的ファイルをHTTPS公開するため、専用サーバー・OpenAI API・有料ドメインは不要です。Supabase FreeとGitHub Freeの公開リポジトリを使い、各無料枠内なら月額0円。Supabase Freeは500 MBのDB枠、低活動が約1週間続くと一時停止の可能性があります。料金条件は https://supabase.com/pricing と https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https を確認してください。

| ファイル | 内容 |
|---|---|
| public/index.html | Portal本体（Ver.1.8の内容を拡張） |
| public/cloud.js | ログイン・データ同期・競合・移行処理 |
| public/manifest.webmanifest | PWA定義 |
| public/sw.js | オフライン用アプリキャッシュ |
| public/icon-192.png、icon-512.png | ホーム画面用アイコン |
| public/.nojekyll | GitHub Pagesの静的配信設定 |
| setup/supabase.sql | DBテーブル・RLS・CAS・過去10版の履歴保存 |
| setup/legacy-v1.8.html | 変更前のHTML（元コードの保全用。実データは含まない） |
| setup/test-report.txt | 実装・検証結果と制約 |

## 2. 旧版データを保存（最重要）

1. 実際に使っているVer.1.8を開き、画面右上の「バックアップ」を押す。
2. `study-portal-backup.json` をPCのフォルダなどに保存し、別の場所にも複製する。各端末で異なる記録があるなら端末ごとに別名でバックアップする。
3. Ver.1.8のHTMLとJSONは削除しない。旧版ファイルを別のブラウザやフォルダから開くと保存先が異なる場合がある。端末内のlocalStorageはURLのオリジン（プロトコル・ホスト・ポート）単位で異なり、新しいHTTPSサイトから旧ファイルの保存領域を直接読み出すことはできない。JSON移行が最も確実。
4. ZIPを展開する。`public` と `setup` を区別する。

## 3. Supabase初期設定（PC推奨）

1. https://supabase.com/dashboard を開き、アカウントを作る。New projectを選ぶ。
2. プロジェクト名を例 `study-portal` とし、Freeプランの組織、利用可能なら日本に近いリージョン（Tokyo等）を選ぶ。強固なDBパスワードを設定する。DBパスワードはPortalのログイン用パスワードと別物。誰にも送らない。
3. プロジェクトの作成後、SQL Editor → New query。`setup/supabase.sql` をテキストエディタで開き、全選択・コピーして貼り付け、Runを押す。成功していることを確認する。エラーなら途中で止め、表示されたエラーを確認する。SQLはトランザクションで作成し、再実行しても既存データを削除しない。Table Editorに `study_portal_state` と `study_portal_history` が存在することを確認。
4. Authentication → Users → Add user → Create new user（名称が違う場合はユーザーを直接作成する機能）。自分のメールアドレスと強固なログイン用パスワードを指定し、管理者としてメール確認済みに設定（Auto Confirm User等）。通常の登録フォームは実装していない。利用者は管理画面で作成する。
5. 個人利用の場合、AuthenticationのSign In / Providersまたは設定で新規ユーザー登録（Allow new users to sign up等）を無効にし、Email/password認証は有効のままにする。これで勝手な登録を防ぐ。管理者で作成した利用者だけがログインする。
6. Project Settings → API Keys（またはConnect/API）で **Project URL**（`https://xxxxx.supabase.co`）と **Publishable key**（`sb_publishable_...`、旧方式ではanon key）を控える。**secret key、service_role key、DBパスワードは絶対にPortalに入力しない。** Publishable keyは公開クライアント用。利用者データを守るのはログインJWT＋RLS。
7. Authentication → URL ConfigurationのSite URLに、次節で得るHTTPSサイトURLを設定することを推奨。今回はメール・パスワード認証だけなのでOAuthリダイレクトは不要。

公式資料： https://supabase.com/docs/guides/auth/passwords ／ https://supabase.com/docs/guides/auth/general-configuration ／ https://supabase.com/docs/guides/getting-started/api-keys ／ https://supabase.com/docs/guides/database/postgres/row-level-security

## 4. GitHub Pagesで無料公開

1. https://github.com/ にアクセスし、アカウントを作成。New repositoryを押す。例：`study-portal`。FreeでPagesを利用する場合はPublicを選択。**公開するのはプログラムだけ**。バックアップJSON、パスワード、個人の学習記録をアップロードしない。
2. リポジトリの画面から Add file → Upload files（空のリポジトリなら uploading an existing file）。ZIPを展開して、**publicフォルダの中身7ファイル**をリポジトリのルートにアップロードする。`public` フォルダ自体やZIPをアップロードするのではなく、`index.html` がルートにあることを確認。`.nojekyll` が表示されない環境ならAdd file → Create new fileで `.nojekyll` を作成してもよい。Commit changes。
3. Settings → Pages → Build and deployment → Source「Deploy from a branch」→ Branch「main」→ 「/(root)」→ Save。Pagesに表示された公開URLを開く（例 `https://<あなたのGitHubユーザー名>.github.io/study-portal/`）。URLは例であり、この納品時点ではまだ発行されていない。
4. HTTPSが有効であることを確認し、Enforce HTTPSが選択可能ならオン。公開ページにVer.2.2と「クラウド同期」が表示されることを確認する。
5. 更新するときは同じリポジトリ・同じURLにpublicファイルを置き換える。URLを変えると端末内保存が別領域になる。Service WorkerのCACHE名も版ごとに変更する。

公式： https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site ／ https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## 5. 最初のログインと既存データの移行

1. PCで公開したHTTPS URLを開く。「設定・ログイン」→ Project URLとPublishable keyを貼り付け→「接続設定を保存」。Authenticationで作成したメール・パスワードを入力してログイン。
2. 「同期済み」を確認。最初は空のアカウントデータが作成される。別端末で既に記録がある場合はクラウドから取得する。
3. 右上「復元」で旧版のバックアップJSONを選ぶ。ログイン中は既存クラウド記録と項目別に統合する。両方で異なる内容は競合画面で選択する。復元前の記録と移行JSONは端末の退避バックアップに保存する。
4. 同じオリジンに旧版localStorageが残る場合は、「この端末の旧版／ゲスト記録を統合」を使うこともできる。別URL・別ブラウザ・SafariとPWAで保存領域が異なる場合はJSONで移行する。
5. 旧版で保存していたChatGPT解説リンク、メモ、プロンプト、理解度、正誤記録、テーマ、お気に入りを確認し、再度バックアップする。

※ 同じアカウントを使う複数の端末で順番に復元すれば、独立した旧版記録を統合できる。初回移行は「共通の初期値」を基準に比較するため、設定や同一問題の内容が異なれば手動選択が必要。過去の意図的な削除を旧版ファイルから自動判別することはできない。ログイン中に何度も古いJSONを復元しないこと。

## 6. iPhone・iPadでアプリ化

1. SafariでPCと同じHTTPS URLを開く。共有メニュー →「ホーム画面に追加」。表示されたら「Webアプリとして開く」をオン →「追加」。
2. ホーム画面のStudy Portalアイコンから開く。初回はネット接続が必要。アプリ内の「設定・ログイン」に同じProject URL・Publishable keyを入力し、同じメール・パスワードでログインする（Safariとホーム画面アプリで保存領域が分かれる場合がある）。
3. 「同期済み」になるとPCのデータが表示される。iPadも同様。PCはブラウザから同じURLを利用でき、対応ブラウザならインストール機能も利用可能。
4. PWAのオフライン利用には一度オンラインで全ファイルを読み込んでおく。ホーム画面アプリを起動し、機内モードにして再起動できるか確認する。

公式： https://support.apple.com/ja-jp/guide/iphone/iphea86e5236/ios ／ https://support.apple.com/ja-jp/guide/ipad/ipad8f1f7a29/ipados

## 7. 同期・競合・保存の仕組み

```
 PC端末保存 ── HTTPS ─┐
 iPhone端末保存 ─ HTTPS ├── Supabase Auth → PostgreSQL (RLS, revision)
 iPad端末保存 ── HTTPS ┘                 └── 直前10版の履歴
```

- 保存操作は端末内に先に記録。オンラインであれば約1.2秒後に送信、アプリ表示中は20秒間隔で取得し、起動・再接続・画面復帰・手動操作でも同期する。通信が遅い場合や未保存の入力・競合がある場合は待機する。閉じたアプリのバックグラウンド常時同期は保証しない。
- 端末が保存している「前回同期済みのスナップショット」と端末の現在値、クラウドの現在値を比較。異なる問題や異なる項目の変更は原則自動統合。同一項目の異なる変更は競合として自動保存を停止する。配列（お気に入り、解答履歴、登録リンクの配列など）は一部を除き一単位として競合判定し、誤った自動統合や削除復活を避ける。最近の学習は重複なしで最大15件に統合する。現在選択中の問題（画面カーソル）は端末別。テーマ、原本、モード等の実際に保存された設定は同期対象。
- サーバー側のrevision一致条件（CAS）で古い内容の無条件上書きを防ぐ。同時に書き込まれた場合は再取得・再計算。同一アカウントの直前10版を履歴テーブルに保持。
- 競合時は両方の内容を画面で比較し、「この端末」または「クラウド」を各項目で選択して確定する。別途両方のJSONを出力できる。競合・移行の前の退避データも保存する。容量不足時には退避できない場合があるのでダウンロードしてから操作する。
- 「同期済み」はクラウドの取得または保存が成功したことを意味する。オフライン・通信エラー・競合は別表示。ログアウトしても未送信のアカウントデータを端末に残す。再度同じアカウントでログインして同期する。ブラウザの複数タブは避ける。同じ保存領域を他タブが更新した場合は同期を停止する。
- 通信エラーは自動再試行。認証期限切れはログアウト・再ログイン。Freeプロジェクト停止時は管理画面で再開。同期ボタンが無効の場合は入力を保存・競合を解消する。
- `study_portal_state` は利用者ごとの現在値、`study_portal_history` は直前10版。管理者はTable Editorで履歴を確認できる。クラウドの履歴から復元する専用UIは未実装。復元は履歴payloadをJSONに取り出し、通常バックアップのsel（選択情報）を付加して、アプリの復元機能で慎重に統合する。DBの直接編集はCAS整合性を壊すため避ける。

## 8. 導入後の実機受入テスト

| テスト | 確認方法 |
|---|---|
| PC→iPhone | PCで問題メモ・ChatGPT URL・科目プロンプトを保存し、iPhoneで「今すぐ同期」。一致するか確認 |
| iPhone→PC | iPhoneでテーマ・お気に入り・自力正誤を変更し、PCで同期。一致を確認 |
| iPad | 同じアカウントで起動し、記録と設定が表示されることを確認 |
| オフライン | iPhoneを機内モードにしメモ保存、アプリを閉じて再起動。再接続後にPCへ反映するか確認 |
| 非競合 | 同じ基準から、一方は問1、他方は問2を編集。再接続して両方残ることを確認 |
| 競合 | 同じメモを別々に編集。競合表示、両方の退避、選択後の同期を確認 |
| アカウント分離 | 管理者でテスト利用者を別に作成。元の記録が見えないことを確認（RLSも確認） |
| JSON復元 | 旧版のコピーで試し、元データと設定が保持されることを確認 |
| PWA | ホーム画面アイコン・HTTPS・オフライン再起動を確認 |

## 9. 制限と安全上の注意

- 本物のSupabaseプロジェクトへの接続・SQL実行、GitHub Pagesへの公開、実機iOS/iPadOSでのPWA動作は未実施。模擬RESTと独立したChromium環境によるテスト結果は `setup/test-report.txt` を参照。ここでいう実装は実際のSupabase REST/Authを呼ぶコードとDB定義を提供することを意味する。自分のサービス設定が必要。
- パスワードは保存しないが、セッションのアクセストークン・リフレッシュトークンおよびアカウント別学習データはブラウザ内のlocalStorageに保存する。端末内で暗号化していない。共有PCや公共端末では使用しない。ログアウトはアカウントデータを画面から切り離すが、端末から完全消去する操作ではない。紛失時はSupabase側でセッション無効化等を検討する。
- Supabase RLSは利用者ごとの閲覧・更新を制限。管理者はDBを閲覧できる。パスワード再設定やMFAの専用画面は未実装。パスワードを忘れた場合は管理者のAuthentication管理手順で対処する。認証プロバイダーと公開ホストの仕様・料金は変更され得る。
- アプリのPWAキャッシュは本体ファイルのみ。過去問PDF、外部サイト、ChatGPT会話本文は保存しない。ChatGPT解説URLと手動保存したプロンプトを同期する。ChatGPT会話の直接自動取得や毎日0時の自動更新は未実装。
- 保存済みの内容のみ同期。入力中の未保存内容を同期しない。端末の選択中の問題とUIの展開状態、接続情報・認証セッションは各端末専用。
- 同期は4 MiB以下のJSONを対象とする。ブラウザのlocalStorage容量は環境差があり、現在値と前回同期済み値、退避データを保存するため実用上はより小さくなる。大容量データは分割型DB＋IndexedDBへの移行が必要。PWAの保存領域はOSにより消去される場合もある。「端末保存の保護を要求」はブラウザ依存で、永続保証はない。重要なデータは定期的にJSONバックアップを保存する。
- SQLは利用者本人の行を保護し、アプリの書き込みはCAS関数を使用。悪意のある本人やDB管理者による直接操作、クラウドプロバイダー障害、端末故障、XSS等まで完全に防ぐことはできない。個人利用のための保守可能な構成であり、企業向けセキュリティ監査は未実施。


## Ver.2.2：解説閲覧回数

登録した解説は閲覧記録0回から開始します。解説を開くボタンまたは通常リンクのクリック（中クリックを含む）で起動操作を1回記録します。別の方法で読んだ場合は「手動で閲覧 +1」、誤操作は「最新1回を取消」を使用します。問題ボタンに解説件数と閲覧合計を表示し、* は0回の解説があることを示します。全資格の保存済み解説の検索欄では0回／1回以上を絞り込めます。閲覧操作の記録であり、ChatGPTの表示成功・本文の読了・理解を検知する機能ではありません。旧版の履歴は推測で埋めません。URLを変更すると別URLとして集計し、旧URLの履歴は保存データに残ります。

閲覧記録は端末ごとに一意のイベントIDで保存し、別端末からの同時追加を既存の三者比較同期で統合します。JSONバックアップ・旧版復元にも含まれます。Ver.2.1からは public/index.html、cloud.js、sw.js の3ファイルを置き換えてください。Supabase SQLの再実行は不要です。更新前にJSONバックアップを取り、全端末で新版に更新してください。


## Ver.2.2：起動時のランダム推薦

- 起動・ページ再読み込みのたびに、現在の記録でChatGPT解説URLが登録されていない問題を選び、該当する資格・科目・年度・問番号のページを表示します。「別の問題をランダムに選ぶ」でも切り替え可能です。候補が複数あるとき直前の候補を除外します。まず資格を均等抽選し、次にその資格内の対象問題を均等抽選するため、問題数の多い資格に偏りにくくなります。
- 登録済みの解説は閲覧0回でも推薦から除外します。未閲覧は保存済み解説の0回フィルターから確認します。問題別の個別URLにChatGPT会話URLを保存した場合も除外します（資格全体用のChatGPT起動リンクは除外条件にしません）。
- 公開例のみの消防設備士特類、大問数が未確認のアクチュアリーの年度・科目は推薦対象外（公式PDFで確認した大問数を入力すれば対象に追加）。高圧ガス甲種機械は既存の解説リンクがある2024・2025年度を対象。その他の年度制試験は原則2025年度以前、気象は既存登録回、SCは既存公開回を対象。既存カタログの年度・問数・リンクは全件の実在確認を保証しません。公式資料を確認してください。推薦対象外でも従来の手動選択は利用できます。
- ログイン中の起動時は端末キャッシュから選び、最初の同期後に登録済みと判明した場合は候補を更新します。利用者の操作開始後は自動で学習画面を切り替えません。オフライン時は端末内の記録を参照するため、別端末で未同期の登録が推薦される可能性があります。
- ChatGPTの全履歴を自動取得する機能ではありません。未登録は質問していないことの証明ではなく、Portalに解説リンクがないことを意味します。
- PWAを単に前面に戻しただけでページの再読み込みが発生しない場合は、学習中の問題を保持します。推薦ボタンで任意に変更できます。


---

### 2.3 原資料：Ver2.3_使い方.md

出典ファイル：`Study_Portal_Ver2.3.zip`

# Study Portal Ver.2.3 — 手元PDF教材対応

## Windowsでの導入（おすすめ）
1. Ver.2.2を開き、バックアップJSONを保存する。古いフォルダは消さない。
2. `Study_Portal_Ver2.3_update.zip` の中身を新しいフォルダ（例：`F:\Study_Portal_Ver2.3_update`）へ展開する。
3. 下の9種類のPDF本体を `index.html` と同じフォルダに置き、指定のファイル名にする。元PDFは残す。拡張子の二重付与に注意。
4. `index.html` をChrome等で開き、旧版JSONを復元する。既存の資格・科目・メモ・解説URL・閲覧履歴・設定を確認する。
5. 対象資格を選び、「手元の過去問PDFを開く」を押す。必要ならPDFページを入力する。目次から年度・科目・問を探す。
6. 問題の画像をコピーして、生成プロンプトとともにChatGPTに添付する。ローカルパスだけではChatGPTはPDFを閲覧できない。

画像の教材はWindowsのショートカット（.lnk）です。ショートカットを新フォルダへ移動するだけではPDFをブラウザで開けません。右クリック→プロパティ→リンク先を確認し、PDF本体をコピーするか、付属の `教材コピー補助.ps1` をWindows PowerShellで実行してください。補助スクリプトは元のFドライブフォルダと新フォルダを検索し、一意に特定できたPDFを確認後にコピーします。上書き・削除はしません。複数候補・リンク切れは手動で解決してください。環境によってPowerShellの実行制限がある場合は無理に解除せず、手動でコピーしてください。Windows実機でのスクリプト実行は未検証です。

## PDFファイル名対応表（9件）
| 教材 | 保存するファイル名 |
|---|---|
| 1級管工事施工管理 第一次検定問題解説集 | `管工事1級_過去問.pdf` |
| 1級電気工事施工管理 第一次検定問題解説集 | `電気工事1級_過去問.pdf` |
| 1級電気通信工事施工管理 第一次検定問題解説集 | `電気通信工事1級_過去問.pdf` |
| 建築基準適合判定資格者の手引き | `建築基準適合判定資格者_過去問.pdf` |
| 高圧ガス製造保安責任者 甲種化学・機械 | `高圧ガス甲種化学機械_過去問.pdf` |
| 設備士試験問題 解答例集 | `空気調和衛生工学会設備士_過去問.pdf` |
| 第一級陸上無線技術士試験 | `第一級陸上無線技術士_過去問.pdf` |
| 電気通信主任技術者 伝送交換設備及び設備管理 | `電気通信主任技術者_伝送交換設備.pdf` |
| 電気通信主任技術者 電気通信システム | `電気通信主任技術者_電気通信システム.pdf` |

指定名への変更が面倒な場合は「教材フォルダを選択」で元ファイル名から関連付けます（PDF本体のみ、候補が複数なら個別選択）。この関連付けはページを開いている間だけ保持されます。同名のPDFをHTMLと同じフォルダに置く方法なら、次回から選択不要です。

## クラウド版・iPhone・iPad
公開済みのPortalでは、公開先の `index.html` と `sw.js` を置き換えてください。`cloud.js`、manifest、アイコンは従来のものを維持しています。個人のPDF、JSONバックアップ、ショートカット、補助スクリプトは公開リポジトリにアップロードしないでください。HTTPSサイトからPCのFドライブを直接開くことはできません。各端末で「この教材のPDFを選択」または対応ブラウザで「教材フォルダを選択」を利用します。PDFは端末にある必要があります。学習データのクラウド同期とPDFファイル自体の同期は別です。実クラウド、iPhone・iPadでの動作は未検証です。

## 新規資格区分（4区分・10科目）
- 一級建築基準適合判定資格者：考査A、考査B
- 空気調和・衛生工学会設備士（学会資格）：空調部門、衛生部門
- 電気通信主任技術者・伝送交換：電気通信システム、伝送交換設備及び設備管理、法規（法規は該当教材なしのためWeb参照）
- 高圧ガス・甲種化学：法令、保安管理技術、学識（記述式）
既存甲種機械、施工管理3区分、一陸技は既存ID・科目名を維持。全21区分83科目。新規資格は問題冊子で確認した大問数を入力でき、確認した年度・回次のみランダム推薦候補に加わる。教材本体未提供のため収録年度・問数・ページ対応は未確認。選択年度は記録用候補であり、収録を保証しない。

## 検証範囲
ChromiumのインラインHTML・模擬ストレージで21区分83科目の生成、PDF9種の関連付け表示、個別PDF選択、法規Webへの切替、以前登録したURLの保持、確認済み問数の登録・推薦、390px幅を確認。JavaScriptエラー0件。実際のfile://ナビゲーションは検証環境の制限で不可。PDF本体とWindows実機のリンク先は未確認。クラウドコード・SQLを変更せず、実クラウド再試験は未実施。

## 資格情報の参照先
- 国土交通省：https://www.mlit.go.jp/jutakukentiku/build/jutakukentiku_house_fr_000028.html
- 建築行政情報センター：https://www2.icba.or.jp/products/detail.php?product_id=614
- 空気調和・衛生工学会：https://www.shasej.org/setsubishiweb/setubishi.html
- 建築設備技術者協会：https://www.jabmee.or.jp/publication/
- 日本データ通信協会：https://www.dekyo.or.jp/shiken/chief/guide/287
- 高圧ガス保安協会：https://www.khk.or.jp/public_information/public_introduction/publications/new_publication.html


---

### 2.4 原資料：README.md

出典ファイル：`Study_Portal_Ver2.4.zip`

# Ver.2.4 — 消防設備士甲種特類の年度別PDF対応

Ver.2.3のバックアップJSONを保存し、新しいフォルダ `F:\Study_Portal_Ver2.4_update` に展開。以前の教材も同じフォルダにコピーし、index.htmlを開いてJSONを復元する。

消防設備士・甲種特類を選び、年度または日付を選択すると、問題用紙と解答・解説の専用ボタンが表示される。対応資料のないボタンは無効。旧「公開例・演習」の記録も残る。2024年1月18日版と2024年度版は別教材。問題数は実物を確認して手入力する。

## 新たに追加したPDFの指定名

- `消防設備士特類_2026_問題.pdf`
- `消防設備士特類_2025_問題.pdf`
- `消防設備士特類_2025_解答.pdf`
- `消防設備士特類_2024_問題.pdf`
- `消防設備士特類_2024_解答.pdf`
- `消防設備士特類_2024-01-18_解答.pdf`
- `消防設備士特類_2023_問題.pdf`
- `消防設備士特類_2023_解答.pdf`
- `消防設備士特類_2022-05-18_問題.pdf`

画像の9件はショートカットなので、実際のPDF本体を同じフォルダに上記の名前でコピーする。付属の教材コピー補助.ps1は旧フォルダまたは指定したフォルダからショートカット先を取得し、候補が一意の場合のみ確認してコピーする。元PDFや既存ファイルを削除・上書きしない。元のPDF名のまま使う場合、画面上の「教材フォルダを選択」で関連付ける（ページを開いている間のみ）。

クラウド公開済みの場合は index.html と sw.js を更新する。PDF・バックアップ・ショートカットは公開しない。HTTPS上では端末内PDFを選択する必要がある。実際のPDF本体・Windowsでのショートカット解決・実クラウドは未検証。Chromium模擬環境で全6選択肢・9ファイルの開くパス、欠落時のボタン無効、手動問題数、解答PDF選択、旧公開例、全83科目のプロンプト生成を確認。

以下は前版の既存教材に関する説明（フォルダ例を2.4に変更）。

# Study Portal Ver.2.4 — 手元PDF教材対応

## Windowsでの導入（おすすめ）
1. Ver.2.3を開き、バックアップJSONを保存する。古いフォルダは消さない。
2. `Study_Portal_Ver2.4_update.zip` の中身を新しいフォルダ（例：`F:\Study_Portal_Ver2.4_update`）へ展開する。
3. 下の9種類のPDF本体を `index.html` と同じフォルダに置き、指定のファイル名にする。元PDFは残す。拡張子の二重付与に注意。
4. `index.html` をChrome等で開き、旧版JSONを復元する。既存の資格・科目・メモ・解説URL・閲覧履歴・設定を確認する。
5. 対象資格を選び、「手元の過去問PDFを開く」を押す。必要ならPDFページを入力する。目次から年度・科目・問を探す。
6. 問題の画像をコピーして、生成プロンプトとともにChatGPTに添付する。ローカルパスだけではChatGPTはPDFを閲覧できない。

画像の教材はWindowsのショートカット（.lnk）です。ショートカットを新フォルダへ移動するだけではPDFをブラウザで開けません。右クリック→プロパティ→リンク先を確認し、PDF本体をコピーするか、付属の `教材コピー補助.ps1` をWindows PowerShellで実行してください。補助スクリプトは元のFドライブフォルダと新フォルダを検索し、一意に特定できたPDFを確認後にコピーします。上書き・削除はしません。複数候補・リンク切れは手動で解決してください。環境によってPowerShellの実行制限がある場合は無理に解除せず、手動でコピーしてください。Windows実機でのスクリプト実行は未検証です。

## PDFファイル名対応表（9件）
| 教材 | 保存するファイル名 |
|---|---|
| 1級管工事施工管理 第一次検定問題解説集 | `管工事1級_過去問.pdf` |
| 1級電気工事施工管理 第一次検定問題解説集 | `電気工事1級_過去問.pdf` |
| 1級電気通信工事施工管理 第一次検定問題解説集 | `電気通信工事1級_過去問.pdf` |
| 建築基準適合判定資格者の手引き | `建築基準適合判定資格者_過去問.pdf` |
| 高圧ガス製造保安責任者 甲種化学・機械 | `高圧ガス甲種化学機械_過去問.pdf` |
| 設備士試験問題 解答例集 | `空気調和衛生工学会設備士_過去問.pdf` |
| 第一級陸上無線技術士試験 | `第一級陸上無線技術士_過去問.pdf` |
| 電気通信主任技術者 伝送交換設備及び設備管理 | `電気通信主任技術者_伝送交換設備.pdf` |
| 電気通信主任技術者 電気通信システム | `電気通信主任技術者_電気通信システム.pdf` |

指定名への変更が面倒な場合は「教材フォルダを選択」で元ファイル名から関連付けます（PDF本体のみ、候補が複数なら個別選択）。この関連付けはページを開いている間だけ保持されます。同名のPDFをHTMLと同じフォルダに置く方法なら、次回から選択不要です。

## クラウド版・iPhone・iPad
公開済みのPortalでは、公開先の `index.html` と `sw.js` を置き換えてください。`cloud.js`、manifest、アイコンは従来のものを維持しています。個人のPDF、JSONバックアップ、ショートカット、補助スクリプトは公開リポジトリにアップロードしないでください。HTTPSサイトからPCのFドライブを直接開くことはできません。各端末で「この教材のPDFを選択」または対応ブラウザで「教材フォルダを選択」を利用します。PDFは端末にある必要があります。学習データのクラウド同期とPDFファイル自体の同期は別です。実クラウド、iPhone・iPadでの動作は未検証です。

## 新規資格区分（4区分・10科目）
- 一級建築基準適合判定資格者：考査A、考査B
- 空気調和・衛生工学会設備士（学会資格）：空調部門、衛生部門
- 電気通信主任技術者・伝送交換：電気通信システム、伝送交換設備及び設備管理、法規（法規は該当教材なしのためWeb参照）
- 高圧ガス・甲種化学：法令、保安管理技術、学識（記述式）
既存甲種機械、施工管理3区分、一陸技は既存ID・科目名を維持。全21区分83科目。新規資格は問題冊子で確認した大問数を入力でき、確認した年度・回次のみランダム推薦候補に加わる。教材本体未提供のため収録年度・問数・ページ対応は未確認。選択年度は記録用候補であり、収録を保証しない。

## 検証範囲
ChromiumのインラインHTML・模擬ストレージで21区分83科目の生成、PDF9種の関連付け表示、個別PDF選択、法規Webへの切替、以前登録したURLの保持、確認済み問数の登録・推薦、390px幅を確認。JavaScriptエラー0件。実際のfile://ナビゲーションは検証環境の制限で不可。PDF本体とWindows実機のリンク先は未確認。クラウドコード・SQLを変更せず、実クラウド再試験は未実施。

## 資格情報の参照先
- 国土交通省：https://www.mlit.go.jp/jutakukentiku/build/jutakukentiku_house_fr_000028.html
- 建築行政情報センター：https://www2.icba.or.jp/products/detail.php?product_id=614
- 空気調和・衛生工学会：https://www.shasej.org/setsubishiweb/setubishi.html
- 建築設備技術者協会：https://www.jabmee.or.jp/publication/
- 日本データ通信協会：https://www.dekyo.or.jp/shiken/chief/guide/287
- 高圧ガス保安協会：https://www.khk.or.jp/public_information/public_introduction/publications/new_publication.html


---

# 旧版のクラウド導入資料（参考）
# 技術資格 Study Portal Ver.2.3 — 導入ガイド

## Ver.2.3への更新

全科目・全モード共通の発展欄「この論点を極めた先の世界」を追加しました。科目別プロンプト原本、保存済み解説・プロンプト、クラウド同期処理、データ形式、DB設定は変更していません。新規生成するプロンプトにのみ適用します。

既にVer.2.0／2.1を公開済みの場合は、全端末で同期を完了してJSONバックアップを保存してから、同じ公開URL・同じリポジトリの `index.html`、`cloud.js`、`sw.js` を今回のファイルに置き換えてください。Supabaseの再設定やSQLの再実行は不要です。公開後、オンラインでページを再読み込みし、v2.2の表示と推薦パネルを確認してください。全端末を新版に統一してください。PWAのキャッシュが残る場合は閉じて再度起動・再読み込みしてください。別URLへの移行やストレージの消去は不要です。

## 1. 構成と費用

Ver.1.8のHTMLをベースに17資格区分・73科目・4テーマ・全解説モード・既存の学習記録機能を保持し、Supabase Auth＋PostgreSQL REST APIによる実同期を追加しました。サーバー側でリビジョン照合（CAS）を行います。GitHub Pagesで静的ファイルをHTTPS公開するため、専用サーバー・OpenAI API・有料ドメインは不要です。Supabase FreeとGitHub Freeの公開リポジトリを使い、各無料枠内なら月額0円。Supabase Freeは500 MBのDB枠、低活動が約1週間続くと一時停止の可能性があります。料金条件は https://supabase.com/pricing と https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https を確認してください。

| ファイル | 内容 |
|---|---|
| public/index.html | Portal本体（Ver.1.8の内容を拡張） |
| public/cloud.js | ログイン・データ同期・競合・移行処理 |
| public/manifest.webmanifest | PWA定義 |
| public/sw.js | オフライン用アプリキャッシュ |
| public/icon-192.png、icon-512.png | ホーム画面用アイコン |
| public/.nojekyll | GitHub Pagesの静的配信設定 |
| setup/supabase.sql | DBテーブル・RLS・CAS・過去10版の履歴保存 |
| setup/legacy-v1.8.html | 変更前のHTML（元コードの保全用。実データは含まない） |
| setup/test-report.txt | 実装・検証結果と制約 |

## 2. 旧版データを保存（最重要）

1. 実際に使っているVer.1.8を開き、画面右上の「バックアップ」を押す。
2. `study-portal-backup.json` をPCのフォルダなどに保存し、別の場所にも複製する。各端末で異なる記録があるなら端末ごとに別名でバックアップする。
3. Ver.1.8のHTMLとJSONは削除しない。旧版ファイルを別のブラウザやフォルダから開くと保存先が異なる場合がある。端末内のlocalStorageはURLのオリジン（プロトコル・ホスト・ポート）単位で異なり、新しいHTTPSサイトから旧ファイルの保存領域を直接読み出すことはできない。JSON移行が最も確実。
4. ZIPを展開する。`public` と `setup` を区別する。

## 3. Supabase初期設定（PC推奨）

1. https://supabase.com/dashboard を開き、アカウントを作る。New projectを選ぶ。
2. プロジェクト名を例 `study-portal` とし、Freeプランの組織、利用可能なら日本に近いリージョン（Tokyo等）を選ぶ。強固なDBパスワードを設定する。DBパスワードはPortalのログイン用パスワードと別物。誰にも送らない。
3. プロジェクトの作成後、SQL Editor → New query。`setup/supabase.sql` をテキストエディタで開き、全選択・コピーして貼り付け、Runを押す。成功していることを確認する。エラーなら途中で止め、表示されたエラーを確認する。SQLはトランザクションで作成し、再実行しても既存データを削除しない。Table Editorに `study_portal_state` と `study_portal_history` が存在することを確認。
4. Authentication → Users → Add user → Create new user（名称が違う場合はユーザーを直接作成する機能）。自分のメールアドレスと強固なログイン用パスワードを指定し、管理者としてメール確認済みに設定（Auto Confirm User等）。通常の登録フォームは実装していない。利用者は管理画面で作成する。
5. 個人利用の場合、AuthenticationのSign In / Providersまたは設定で新規ユーザー登録（Allow new users to sign up等）を無効にし、Email/password認証は有効のままにする。これで勝手な登録を防ぐ。管理者で作成した利用者だけがログインする。
6. Project Settings → API Keys（またはConnect/API）で **Project URL**（`https://xxxxx.supabase.co`）と **Publishable key**（`sb_publishable_...`、旧方式ではanon key）を控える。**secret key、service_role key、DBパスワードは絶対にPortalに入力しない。** Publishable keyは公開クライアント用。利用者データを守るのはログインJWT＋RLS。
7. Authentication → URL ConfigurationのSite URLに、次節で得るHTTPSサイトURLを設定することを推奨。今回はメール・パスワード認証だけなのでOAuthリダイレクトは不要。

公式資料： https://supabase.com/docs/guides/auth/passwords ／ https://supabase.com/docs/guides/auth/general-configuration ／ https://supabase.com/docs/guides/getting-started/api-keys ／ https://supabase.com/docs/guides/database/postgres/row-level-security

## 4. GitHub Pagesで無料公開

1. https://github.com/ にアクセスし、アカウントを作成。New repositoryを押す。例：`study-portal`。FreeでPagesを利用する場合はPublicを選択。**公開するのはプログラムだけ**。バックアップJSON、パスワード、個人の学習記録をアップロードしない。
2. リポジトリの画面から Add file → Upload files（空のリポジトリなら uploading an existing file）。ZIPを展開して、**publicフォルダの中身7ファイル**をリポジトリのルートにアップロードする。`public` フォルダ自体やZIPをアップロードするのではなく、`index.html` がルートにあることを確認。`.nojekyll` が表示されない環境ならAdd file → Create new fileで `.nojekyll` を作成してもよい。Commit changes。
3. Settings → Pages → Build and deployment → Source「Deploy from a branch」→ Branch「main」→ 「/(root)」→ Save。Pagesに表示された公開URLを開く（例 `https://<あなたのGitHubユーザー名>.github.io/study-portal/`）。URLは例であり、この納品時点ではまだ発行されていない。
4. HTTPSが有効であることを確認し、Enforce HTTPSが選択可能ならオン。公開ページにVer.2.3と「クラウド同期」が表示されることを確認する。
5. 更新するときは同じリポジトリ・同じURLにpublicファイルを置き換える。URLを変えると端末内保存が別領域になる。Service WorkerのCACHE名も版ごとに変更する。

公式： https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site ／ https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## 5. 最初のログインと既存データの移行

1. PCで公開したHTTPS URLを開く。「設定・ログイン」→ Project URLとPublishable keyを貼り付け→「接続設定を保存」。Authenticationで作成したメール・パスワードを入力してログイン。
2. 「同期済み」を確認。最初は空のアカウントデータが作成される。別端末で既に記録がある場合はクラウドから取得する。
3. 右上「復元」で旧版のバックアップJSONを選ぶ。ログイン中は既存クラウド記録と項目別に統合する。両方で異なる内容は競合画面で選択する。復元前の記録と移行JSONは端末の退避バックアップに保存する。
4. 同じオリジンに旧版localStorageが残る場合は、「この端末の旧版／ゲスト記録を統合」を使うこともできる。別URL・別ブラウザ・SafariとPWAで保存領域が異なる場合はJSONで移行する。
5. 旧版で保存していたChatGPT解説リンク、メモ、プロンプト、理解度、正誤記録、テーマ、お気に入りを確認し、再度バックアップする。

※ 同じアカウントを使う複数の端末で順番に復元すれば、独立した旧版記録を統合できる。初回移行は「共通の初期値」を基準に比較するため、設定や同一問題の内容が異なれば手動選択が必要。過去の意図的な削除を旧版ファイルから自動判別することはできない。ログイン中に何度も古いJSONを復元しないこと。

## 6. iPhone・iPadでアプリ化

1. SafariでPCと同じHTTPS URLを開く。共有メニュー →「ホーム画面に追加」。表示されたら「Webアプリとして開く」をオン →「追加」。
2. ホーム画面のStudy Portalアイコンから開く。初回はネット接続が必要。アプリ内の「設定・ログイン」に同じProject URL・Publishable keyを入力し、同じメール・パスワードでログインする（Safariとホーム画面アプリで保存領域が分かれる場合がある）。
3. 「同期済み」になるとPCのデータが表示される。iPadも同様。PCはブラウザから同じURLを利用でき、対応ブラウザならインストール機能も利用可能。
4. PWAのオフライン利用には一度オンラインで全ファイルを読み込んでおく。ホーム画面アプリを起動し、機内モードにして再起動できるか確認する。

公式： https://support.apple.com/ja-jp/guide/iphone/iphea86e5236/ios ／ https://support.apple.com/ja-jp/guide/ipad/ipad8f1f7a29/ipados

## 7. 同期・競合・保存の仕組み

```
 PC端末保存 ── HTTPS ─┐
 iPhone端末保存 ─ HTTPS ├── Supabase Auth → PostgreSQL (RLS, revision)
 iPad端末保存 ── HTTPS ┘                 └── 直前10版の履歴
```

- 保存操作は端末内に先に記録。オンラインであれば約1.2秒後に送信、アプリ表示中は20秒間隔で取得し、起動・再接続・画面復帰・手動操作でも同期する。通信が遅い場合や未保存の入力・競合がある場合は待機する。閉じたアプリのバックグラウンド常時同期は保証しない。
- 端末が保存している「前回同期済みのスナップショット」と端末の現在値、クラウドの現在値を比較。異なる問題や異なる項目の変更は原則自動統合。同一項目の異なる変更は競合として自動保存を停止する。配列（お気に入り、解答履歴、登録リンクの配列など）は一部を除き一単位として競合判定し、誤った自動統合や削除復活を避ける。最近の学習は重複なしで最大15件に統合する。現在選択中の問題（画面カーソル）は端末別。テーマ、原本、モード等の実際に保存された設定は同期対象。
- サーバー側のrevision一致条件（CAS）で古い内容の無条件上書きを防ぐ。同時に書き込まれた場合は再取得・再計算。同一アカウントの直前10版を履歴テーブルに保持。
- 競合時は両方の内容を画面で比較し、「この端末」または「クラウド」を各項目で選択して確定する。別途両方のJSONを出力できる。競合・移行の前の退避データも保存する。容量不足時には退避できない場合があるのでダウンロードしてから操作する。
- 「同期済み」はクラウドの取得または保存が成功したことを意味する。オフライン・通信エラー・競合は別表示。ログアウトしても未送信のアカウントデータを端末に残す。再度同じアカウントでログインして同期する。ブラウザの複数タブは避ける。同じ保存領域を他タブが更新した場合は同期を停止する。
- 通信エラーは自動再試行。認証期限切れはログアウト・再ログイン。Freeプロジェクト停止時は管理画面で再開。同期ボタンが無効の場合は入力を保存・競合を解消する。
- `study_portal_state` は利用者ごとの現在値、`study_portal_history` は直前10版。管理者はTable Editorで履歴を確認できる。クラウドの履歴から復元する専用UIは未実装。復元は履歴payloadをJSONに取り出し、通常バックアップのsel（選択情報）を付加して、アプリの復元機能で慎重に統合する。DBの直接編集はCAS整合性を壊すため避ける。

## 8. 導入後の実機受入テスト

| テスト | 確認方法 |
|---|---|
| PC→iPhone | PCで問題メモ・ChatGPT URL・科目プロンプトを保存し、iPhoneで「今すぐ同期」。一致するか確認 |
| iPhone→PC | iPhoneでテーマ・お気に入り・自力正誤を変更し、PCで同期。一致を確認 |
| iPad | 同じアカウントで起動し、記録と設定が表示されることを確認 |
| オフライン | iPhoneを機内モードにしメモ保存、アプリを閉じて再起動。再接続後にPCへ反映するか確認 |
| 非競合 | 同じ基準から、一方は問1、他方は問2を編集。再接続して両方残ることを確認 |
| 競合 | 同じメモを別々に編集。競合表示、両方の退避、選択後の同期を確認 |
| アカウント分離 | 管理者でテスト利用者を別に作成。元の記録が見えないことを確認（RLSも確認） |
| JSON復元 | 旧版のコピーで試し、元データと設定が保持されることを確認 |
| PWA | ホーム画面アイコン・HTTPS・オフライン再起動を確認 |

## 9. 制限と安全上の注意

- 本物のSupabaseプロジェクトへの接続・SQL実行、GitHub Pagesへの公開、実機iOS/iPadOSでのPWA動作は未実施。模擬RESTと独立したChromium環境によるテスト結果は `setup/test-report.txt` を参照。ここでいう実装は実際のSupabase REST/Authを呼ぶコードとDB定義を提供することを意味する。自分のサービス設定が必要。
- パスワードは保存しないが、セッションのアクセストークン・リフレッシュトークンおよびアカウント別学習データはブラウザ内のlocalStorageに保存する。端末内で暗号化していない。共有PCや公共端末では使用しない。ログアウトはアカウントデータを画面から切り離すが、端末から完全消去する操作ではない。紛失時はSupabase側でセッション無効化等を検討する。
- Supabase RLSは利用者ごとの閲覧・更新を制限。管理者はDBを閲覧できる。パスワード再設定やMFAの専用画面は未実装。パスワードを忘れた場合は管理者のAuthentication管理手順で対処する。認証プロバイダーと公開ホストの仕様・料金は変更され得る。
- アプリのPWAキャッシュは本体ファイルのみ。過去問PDF、外部サイト、ChatGPT会話本文は保存しない。ChatGPT解説URLと手動保存したプロンプトを同期する。ChatGPT会話の直接自動取得や毎日0時の自動更新は未実装。
- 保存済みの内容のみ同期。入力中の未保存内容を同期しない。端末の選択中の問題とUIの展開状態、接続情報・認証セッションは各端末専用。
- 同期は4 MiB以下のJSONを対象とする。ブラウザのlocalStorage容量は環境差があり、現在値と前回同期済み値、退避データを保存するため実用上はより小さくなる。大容量データは分割型DB＋IndexedDBへの移行が必要。PWAの保存領域はOSにより消去される場合もある。「端末保存の保護を要求」はブラウザ依存で、永続保証はない。重要なデータは定期的にJSONバックアップを保存する。
- SQLは利用者本人の行を保護し、アプリの書き込みはCAS関数を使用。悪意のある本人やDB管理者による直接操作、クラウドプロバイダー障害、端末故障、XSS等まで完全に防ぐことはできない。個人利用のための保守可能な構成であり、企業向けセキュリティ監査は未実施。


## Ver.2.3：解説閲覧回数

登録した解説は閲覧記録0回から開始します。解説を開くボタンまたは通常リンクのクリック（中クリックを含む）で起動操作を1回記録します。別の方法で読んだ場合は「手動で閲覧 +1」、誤操作は「最新1回を取消」を使用します。問題ボタンに解説件数と閲覧合計を表示し、* は0回の解説があることを示します。全資格の保存済み解説の検索欄では0回／1回以上を絞り込めます。閲覧操作の記録であり、ChatGPTの表示成功・本文の読了・理解を検知する機能ではありません。旧版の履歴は推測で埋めません。URLを変更すると別URLとして集計し、旧URLの履歴は保存データに残ります。

閲覧記録は端末ごとに一意のイベントIDで保存し、別端末からの同時追加を既存の三者比較同期で統合します。JSONバックアップ・旧版復元にも含まれます。Ver.2.1からは public/index.html、cloud.js、sw.js の3ファイルを置き換えてください。Supabase SQLの再実行は不要です。更新前にJSONバックアップを取り、全端末で新版に更新してください。


## Ver.2.3：起動時のランダム推薦

- 起動・ページ再読み込みのたびに、現在の記録でChatGPT解説URLが登録されていない問題を選び、該当する資格・科目・年度・問番号のページを表示します。「別の問題をランダムに選ぶ」でも切り替え可能です。候補が複数あるとき直前の候補を除外します。まず資格を均等抽選し、次にその資格内の対象問題を均等抽選するため、問題数の多い資格に偏りにくくなります。
- 登録済みの解説は閲覧0回でも推薦から除外します。未閲覧は保存済み解説の0回フィルターから確認します。問題別の個別URLにChatGPT会話URLを保存した場合も除外します（資格全体用のChatGPT起動リンクは除外条件にしません）。
- 公開例のみの消防設備士特類、大問数が未確認のアクチュアリーの年度・科目は推薦対象外（公式PDFで確認した大問数を入力すれば対象に追加）。高圧ガス甲種機械は既存の解説リンクがある2024・2025年度を対象。その他の年度制試験は原則2025年度以前、気象は既存登録回、SCは既存公開回を対象。既存カタログの年度・問数・リンクは全件の実在確認を保証しません。公式資料を確認してください。推薦対象外でも従来の手動選択は利用できます。
- ログイン中の起動時は端末キャッシュから選び、最初の同期後に登録済みと判明した場合は候補を更新します。利用者の操作開始後は自動で学習画面を切り替えません。オフライン時は端末内の記録を参照するため、別端末で未同期の登録が推薦される可能性があります。
- ChatGPTの全履歴を自動取得する機能ではありません。未登録は質問していないことの証明ではなく、Portalに解説リンクがないことを意味します。
- PWAを単に前面に戻しただけでページの再読み込みが発生しない場合は、学習中の問題を保持します。推薦ボタンで任意に変更できます。


---

### 2.4 原資料：Ver2.4_使い方.md

出典ファイル：`Study_Portal_Ver2.4.zip`

# Ver.2.4 — 消防設備士甲種特類の年度別PDF対応

Ver.2.3のバックアップJSONを保存し、新しいフォルダ `F:\Study_Portal_Ver2.4_update` に展開。以前の教材も同じフォルダにコピーし、index.htmlを開いてJSONを復元する。

消防設備士・甲種特類を選び、年度または日付を選択すると、問題用紙と解答・解説の専用ボタンが表示される。対応資料のないボタンは無効。旧「公開例・演習」の記録も残る。2024年1月18日版と2024年度版は別教材。問題数は実物を確認して手入力する。

## 新たに追加したPDFの指定名

- `消防設備士特類_2026_問題.pdf`
- `消防設備士特類_2025_問題.pdf`
- `消防設備士特類_2025_解答.pdf`
- `消防設備士特類_2024_問題.pdf`
- `消防設備士特類_2024_解答.pdf`
- `消防設備士特類_2024-01-18_解答.pdf`
- `消防設備士特類_2023_問題.pdf`
- `消防設備士特類_2023_解答.pdf`
- `消防設備士特類_2022-05-18_問題.pdf`

画像の9件はショートカットなので、実際のPDF本体を同じフォルダに上記の名前でコピーする。付属の教材コピー補助.ps1は旧フォルダまたは指定したフォルダからショートカット先を取得し、候補が一意の場合のみ確認してコピーする。元PDFや既存ファイルを削除・上書きしない。元のPDF名のまま使う場合、画面上の「教材フォルダを選択」で関連付ける（ページを開いている間のみ）。

クラウド公開済みの場合は index.html と sw.js を更新する。PDF・バックアップ・ショートカットは公開しない。HTTPS上では端末内PDFを選択する必要がある。実際のPDF本体・Windowsでのショートカット解決・実クラウドは未検証。Chromium模擬環境で全6選択肢・9ファイルの開くパス、欠落時のボタン無効、手動問題数、解答PDF選択、旧公開例、全83科目のプロンプト生成を確認。

以下は前版の既存教材に関する説明（フォルダ例を2.4に変更）。

# Study Portal Ver.2.4 — 手元PDF教材対応

## Windowsでの導入（おすすめ）
1. Ver.2.3を開き、バックアップJSONを保存する。古いフォルダは消さない。
2. `Study_Portal_Ver2.4_update.zip` の中身を新しいフォルダ（例：`F:\Study_Portal_Ver2.4_update`）へ展開する。
3. 下の9種類のPDF本体を `index.html` と同じフォルダに置き、指定のファイル名にする。元PDFは残す。拡張子の二重付与に注意。
4. `index.html` をChrome等で開き、旧版JSONを復元する。既存の資格・科目・メモ・解説URL・閲覧履歴・設定を確認する。
5. 対象資格を選び、「手元の過去問PDFを開く」を押す。必要ならPDFページを入力する。目次から年度・科目・問を探す。
6. 問題の画像をコピーして、生成プロンプトとともにChatGPTに添付する。ローカルパスだけではChatGPTはPDFを閲覧できない。

画像の教材はWindowsのショートカット（.lnk）です。ショートカットを新フォルダへ移動するだけではPDFをブラウザで開けません。右クリック→プロパティ→リンク先を確認し、PDF本体をコピーするか、付属の `教材コピー補助.ps1` をWindows PowerShellで実行してください。補助スクリプトは元のFドライブフォルダと新フォルダを検索し、一意に特定できたPDFを確認後にコピーします。上書き・削除はしません。複数候補・リンク切れは手動で解決してください。環境によってPowerShellの実行制限がある場合は無理に解除せず、手動でコピーしてください。Windows実機でのスクリプト実行は未検証です。

## PDFファイル名対応表（9件）
| 教材 | 保存するファイル名 |
|---|---|
| 1級管工事施工管理 第一次検定問題解説集 | `管工事1級_過去問.pdf` |
| 1級電気工事施工管理 第一次検定問題解説集 | `電気工事1級_過去問.pdf` |
| 1級電気通信工事施工管理 第一次検定問題解説集 | `電気通信工事1級_過去問.pdf` |
| 建築基準適合判定資格者の手引き | `建築基準適合判定資格者_過去問.pdf` |
| 高圧ガス製造保安責任者 甲種化学・機械 | `高圧ガス甲種化学機械_過去問.pdf` |
| 設備士試験問題 解答例集 | `空気調和衛生工学会設備士_過去問.pdf` |
| 第一級陸上無線技術士試験 | `第一級陸上無線技術士_過去問.pdf` |
| 電気通信主任技術者 伝送交換設備及び設備管理 | `電気通信主任技術者_伝送交換設備.pdf` |
| 電気通信主任技術者 電気通信システム | `電気通信主任技術者_電気通信システム.pdf` |

指定名への変更が面倒な場合は「教材フォルダを選択」で元ファイル名から関連付けます（PDF本体のみ、候補が複数なら個別選択）。この関連付けはページを開いている間だけ保持されます。同名のPDFをHTMLと同じフォルダに置く方法なら、次回から選択不要です。

## クラウド版・iPhone・iPad
公開済みのPortalでは、公開先の `index.html` と `sw.js` を置き換えてください。`cloud.js`、manifest、アイコンは従来のものを維持しています。個人のPDF、JSONバックアップ、ショートカット、補助スクリプトは公開リポジトリにアップロードしないでください。HTTPSサイトからPCのFドライブを直接開くことはできません。各端末で「この教材のPDFを選択」または対応ブラウザで「教材フォルダを選択」を利用します。PDFは端末にある必要があります。学習データのクラウド同期とPDFファイル自体の同期は別です。実クラウド、iPhone・iPadでの動作は未検証です。

## 新規資格区分（4区分・10科目）
- 一級建築基準適合判定資格者：考査A、考査B
- 空気調和・衛生工学会設備士（学会資格）：空調部門、衛生部門
- 電気通信主任技術者・伝送交換：電気通信システム、伝送交換設備及び設備管理、法規（法規は該当教材なしのためWeb参照）
- 高圧ガス・甲種化学：法令、保安管理技術、学識（記述式）
既存甲種機械、施工管理3区分、一陸技は既存ID・科目名を維持。全21区分83科目。新規資格は問題冊子で確認した大問数を入力でき、確認した年度・回次のみランダム推薦候補に加わる。教材本体未提供のため収録年度・問数・ページ対応は未確認。選択年度は記録用候補であり、収録を保証しない。

## 検証範囲
ChromiumのインラインHTML・模擬ストレージで21区分83科目の生成、PDF9種の関連付け表示、個別PDF選択、法規Webへの切替、以前登録したURLの保持、確認済み問数の登録・推薦、390px幅を確認。JavaScriptエラー0件。実際のfile://ナビゲーションは検証環境の制限で不可。PDF本体とWindows実機のリンク先は未確認。クラウドコード・SQLを変更せず、実クラウド再試験は未実施。

## 資格情報の参照先
- 国土交通省：https://www.mlit.go.jp/jutakukentiku/build/jutakukentiku_house_fr_000028.html
- 建築行政情報センター：https://www2.icba.or.jp/products/detail.php?product_id=614
- 空気調和・衛生工学会：https://www.shasej.org/setsubishiweb/setubishi.html
- 建築設備技術者協会：https://www.jabmee.or.jp/publication/
- 日本データ通信協会：https://www.dekyo.or.jp/shiken/chief/guide/287
- 高圧ガス保安協会：https://www.khk.or.jp/public_information/public_introduction/publications/new_publication.html


---

### 2.4.1 原資料：Ver2.4.1_使い方.md

出典ファイル：`Study_Portal_Ver2.4.1_update.zip`

# Ver.2.4.1 消防設備士特類 ショートカット修正

1. Ver.2.4でJSONバックアップを保存します。
2. ZIPの中身を現在の F:\Study_Portal_Ver2.4_update に展開します。既存のHTML名が index.html 以外の場合、バックアップ後に新しい index.html を従来の名前で置き換えてください（同じ場所・同じ名前で開くと旧版の端末データを保持しやすくなります）。旧版のデータは必要に応じJSONから復元します。
3. 同じフォルダに元の9個の .lnk を置き、resolve-shortcuts.cmd をダブルクリックします。管理者権限は不要です。PowerShellの実行ポリシー指定はその起動プロセス限りです。実行を許可できない環境ではPDF本体を選択する従来の機能を利用してください。
4. OKの件数を確認し、Portalを再読込します。消防設備士特類の年度を選んで問題／解答ボタンを押します。

Chromeで .lnk を直接開いてもWindowsのショートカットが起動しない場合があります。補助スクリプトはWindowsのWScript.Shellからリンク先を読み取るだけで、PDFをコピー・変更・実行しません。ローカルの local-targets.js に実在するPDFの参照URLを記録します。候補が複数の場合は勝手に選ばず未解決とします。ファイル移動後は再実行してください。

2026年度は2026年度の問題のみ、2025年度は2025年度の問題と解答です。2024.01.18版と2024年度版は別扱いです。補助スクリプト未実行時は画像から推定した .lnk のリンクを使用します（2025年度問題は利用者提示の名前と完全一致）。それ以外のファイル名の空白・全角表記の差は補助スクリプトが吸収します。

local-targets.js は端末固有のパスを含むためGitHub等へアップロードしないでください。Web公開版・iPhoneでは従来通りPDF本体を選択します。クラウド同期データや他資格のリンク、登録済み学習データの構造は変更していません。


---

### 2.5 原資料：Ver2.5_使い方.md

出典ファイル：`Study_Portal_Ver2.6_update.zip`

# 技術資格 Study Portal Ver.2.5

Ver.2.4ベース（Ver.2.4.1のショートカット処理は不使用）。既存資格21区分・83科目、保存キー・資格ID・科目順・指定プロンプト・特類年度別PDFは維持。

## ローカル版の移行
1. Ver.2.4でJSONバックアップを保存する。
2. ZIPを既存の `F:\Study_Portal_Ver2.4_update` に展開（または新しいフォルダに全PDFとともに展開）。
3. `技術資格 Study Portal Ver.2.5.html` を開く。HTML名が変わるのでローカル保存領域の引継ぎはブラウザ依存。バックアップから復元し、記録を確認する。
4. 下記PDFをHTMLと同じ階層に保存する。相対パスなのでフォルダ名は自由。PDF本体のみ、ショートカット不要。

## 指定ファイル名（完全一致）

- `1級管工事施工管理第一次検定問題解説集2026年版 地域開発研究所.pdf`
- `1級電気通信工事施工管理第一次検定問題解説集 _ 令和7年度-令和2年度 2026年版.pdf`
- `1級電気工事施工管理第一次検定問題解説集2026年版 地域開発研究所.pdf`
- `第一級陸上無線技術士試験.pdf`
- `高圧ガス製造保安責任者 甲種化学･機械試験問題集 令和8年度版.pdf`
- `設備士試験問題 解答例集 令和3年度~令和7年度.pdf`
- `電気通信主任技術者_伝送交換設備及び設備管理.pdf`
- `電気通信主任技術者_電気通信システム.pdf`
- `建築基準適合判定資格者の手引き 令和8年度版.pdf`

消防設備士特類の9ファイルは旧版と同じ指定名。変更不要。
設備士・電気通信主任・建築基準適合判定資格者はVer.2.4に登録済み。重複登録はせず、指定ファイル名へ差替。電気通信主任の法規は既存Web参照のまま。
PDF内の年度・ページ番号は本体を確認していないため自動判定しない。従来の教材フォルダ選択・個別PDF選択も利用可能。

## クラウド版
公開済み環境で更新する場合は新HTML、sw.js、manifest.webmanifest、cloud.js等を同じ公開フォルダに配置する。既存のroot/index.html入口を維持したい場合は新HTMLへのリダイレクトを設定する（クラウド公開用ZIPのindex.htmlはそのためだけの入口）。PWAのIDとscopeを維持し、start_urlを新HTMLへ変更。商用教材PDFは公開リポジトリにアップロードしない。Supabase設定変更不要。

## 制限
実WindowsのFドライブ上のPDF存在・実ファイル閲覧、実Supabase、iPhone PWAは未検証。PDFは同梱しない。


---

### 2.6 原資料：Ver2.6_使い方.md

出典ファイル：`Study_Portal_Ver2.6_update.zip`

# 技術資格 Study Portal Ver.2.6 — ジャンル自動分類

Ver.2.5からの更新。学習データをバックアップしてから現在のフォルダに展開し、新しいHTMLを開いて復元してください。PDFのファイル名・相対パスは変更なし。

## 初回設定（PCのChrome）
Ctrl+Shift+Bでブックマークバーを表示し、Portalの「解説URL＋分類をコピー」リンクをバーへドラッグ。できなければ新規ブックマークを作成し、「ブックマークのコードをコピー」で取得したjavascript:から始まる文字列をURL欄に貼り付ける（アドレスバーではありません）。

## 通常の利用
1. Portalで問題を選択、従来どおり解説プロンプトをChatGPTへ。
2. 回答末尾のSTUDY_PORTAL_META行が出たら、その会話でブックマークを押す。
3. Portalの「ChatGPT会話URL」欄に貼り付けて登録。確認画面で対象問を確認する。複数問は一括登録。通常URLのみも従来どおり。
4. 既存解説には「過去の解説用・分類指示をコピー」を使い、対象の会話で追質問して同じ手順。
5. iPhone等でブックマークが利用できない場合は分類コード（STUDY_PORTAL_META から始まる行）をコピーしてURL欄へ貼り付けると分類のみ登録。URLは従来の方法で登録。

分類はAIの出力であり独立検証済みではない。対象の資格・科目・年度の一致と問番号を検証する。既存分類・URLの重複を避ける。閲覧数・学習到達度・自力正答率は変えない。既存の論点入力も表示に利用する。通常URLだけからChatGPT会話本文を取得しない。ブックマークは現在開いているChatGPTの最新回答から明示された分類行だけを読み取り、クリップボードへコピーする。サーバー送信やAPI料金はなし。ChatGPTの画面構造変更で使えなくなったら分類行の手動コピーを利用。

クラウド同期は既存recordsの一部としてジャンルも保存する。SQL変更なし。PWA利用時は同じ公開先で新しいHTML・sw.js・manifest.webmanifestを置換し、旧版HTMLを削除せずに新しいHTMLを開く。


---

### 2.6.1 原資料：Ver2.6.1_Σ┐«µ¡úµëïΘáå.txt

出典ファイル：`Study_Portal_Ver2.6.1_update.zip`

Ver.2.6.1 分類取得の修正

1. Ver.2.6でJSONバックアップを取る。
2. 現在のフォルダにこのZIPを展開し、同名ファイルを上書きする。HTMLのファイル名はデータ移行事故を防ぐためVer.2.6のまま。表示はVer.2.6.1になる。
3. 古いブックマーク「解説URL＋分類をコピー」を削除し、新しい「解説URL＋分類をコピー（修正版）」をブックマークバーへドラッグする。
4. 既存のChatGPT解説を開いて、新しいブックマークを押す。
5. 自動取得に失敗したら、解説末尾のコードのコピーボタンを押し、新しいブックマークを再度押す。入力ダイアログにCtrl+VしてOK。会話URLと分類をまとめてコピーする。
6. Portalの該当資格・科目・年度に戻ってURL欄に貼り付け、登録する。

クラウド設定・既存データ・PDFのパス・指定プロンプトは変更しない。実ChatGPT画面のDOMにはアクセスできず、模擬テストのみ。


---

### 2.6.2 原資料：Ver2.6.2_修正手順.txt

出典ファイル：`Study_Portal_Ver2.6.2_update_UTF8.zip`

Ver.2.6.2：URLと分類を一括登録する方式に変更

1. 現在のPortalでバックアップを取る。
2. ZIPを現在のフォルダに展開し同名ファイルを上書きする。HTMLのファイル名はデータ移行防止のためVer.2.6のまま、画面表示は2.6.2。
3. Chromeの古い分類用ブックマークを削除。Portalの「分類コピー済み→URLと結合（2.6.2）」をブックマークバーへドラッグする。
4. ChatGPTの解説末尾の STUDY_PORTAL_META コードブロック右上のコピーボタンを押す。
5. 同じChatGPTタブで新ブックマークを押す。クリップボード読み取りの許可が求められたら許可する。結合成功の通知が出る。
   読み取り不可の場合、ブックマークの入力欄へ Ctrl+V → OK。書き込み不可の場合は表示された結合データをコピーする。
6. Portalの該当資格・科目・年度に戻り、URL欄へ Ctrl+V、登録。URL・分類が同時に保存される。登録対象を確認する。

分類コードは該当会話で毎回新しくコピーする。別会話のクリップボードを流用しない。
旧データ、PDFパス、クラウド設定、指定プロンプトは維持。実ChatGPT画面・Windows Chromeでは未検証。Nodeの模擬環境でクリップボード読み取り成功、拒否時の入力、無関係なデータの拒否、URLと分類の一括登録、重複防止を確認。ブラウザでの直接検証は環境の制限により実施できなかった。


---

### 2.6.3 原資料：README_2.6.3.txt

出典ファイル：`Study_Portal_Ver2.6.3_update.zip`

Study Portal Ver.2.6.3

現在のHTMLのファイル名を維持しています。更新は任意です。
先にJSONバックアップを取ってから、ZIPの中身を同じフォルダへ展開してください。
古い分類用ブックマークを削除し、新しい「URL＋分類を一括コピー（2.6.3）」をブックマークバーへドラッグしてください。
ChatGPTの解説画面で新しいブックマークを押して、URL欄に貼り付けて登録。
実際のChatGPT画面は未検証です。模擬回答で分類取得・URL結合・一括登録を確認しました。


---

### 2.7 原資料：README_2.7.txt

出典ファイル：`Study_Portal_Ver2.7_update.zip`

技術資格 Study Portal Ver.2.7 更新手順

1. 現在のPortalでJSONバックアップを保存し、同期済みを確認してください。
2. GitHub Pages利用時：このZIPを展開し、HTML本体・index.html・cloud.js・sw.js・manifest.webmanifest・アイコン2枚を、現在公開しているリポジトリの同じ場所・同じブランチに上書きしコミットしてください。index.htmlは旧ルートURLから本体へ移動するだけの入口です。PDF・個人バックアップは公開しないでください。
3. Actionsで公開完了を確認し、PortalをCtrl+F5で再読込。画面のVer.2.7を確認してください。古いタブは閉じても保存データは削除しないでください。
4. ローカル版の場合は既存フォルダに上書き。既存PDFはそのまま。
5. HTML本体のファイル名は既存のURLと端末保存を維持するため「技術資格 Study Portal Ver.2.6.html」のままです。表示上のバージョンは2.7です。
6. Supabase SQL変更、ブックマーク再登録は不要です。実クラウド接続は未検証。

変更点：
・通常の資格一覧とおすすめから甲種化学を除外。既存甲種化学の記録は旧登録として保存し、甲種機械とは混在させない。旧記録は解説ライブラリや日別明細から参照可能。
・おすすめは保存した解説URLが登録された問題のみ。
・旧05 資格横断ライブラリと旧06 原理シミュレーターの画面を削除。既存辞典データはバックアップに保持。
・今日の新規登録問題数（初回URL登録）、今日解説リンクを開いた問題数、総押下回数、追加解説を含むURL登録問題数を表示。日別明細、グラフ、CSVを追加。日本時間の暦日で集計。各問題を1日1問と数える。手動閲覧加算は押下に含めない。取消は日別押下にも反映。
・既存の保存日時と閲覧記録から復元できる範囲は過去分も集計。日時不明や削除済みの旧履歴は復元不可。
・ログは端末保存と既存クラウドの同期対象。記録キーを維持。

検証：模擬ストレージ付きChromiumで直接URL登録、分類付き登録、日別集計、重複除外、閲覧取消、リンク削除後の履歴維持、再読み込み、登録済みのみの推薦、画面幅390px、JSエラーなしを確認。クラウドのイベントマップ統合は単体テスト。実Supabase・GitHub Pages・実機は未検証。


---

### 2.7.1 原資料：README_2.7.1.txt

出典ファイル：`Study_Portal_Ver2.7.1_update.zip`

技術資格 Study Portal Ver.2.7.1

Ver.2.7の初期年度のみ変更。最初の候補が2026年の場合、対応する2024年の候補を優先。2026年の選択肢・保存データは削除しない。回次のみの試験、2025年が最新の試験、公開例は従来どおり。保存済みの選択やおすすめ、履歴からの移動は対象の年度を維持。

既存PortalでJSONバックアップを取得。ZIPのREADME以外のファイルをGitHub Pagesの同一フォルダへ上書きしコミット。公開後Ctrl+F5で再読込。ローカル版も同じフォルダへ上書き。HTML名、保存キー、DB定義は変更なし。Supabase再設定・ブックマーク再登録不要。PDFとバックアップは公開しない。


---

### 2.7.2 原資料：README_2.7.2.txt

出典ファイル：`Study_Portal_Ver2.7.2_update.zip`

技術資格 Study Portal Ver.2.7.2

今日の学習進捗は従来の位置に維持。日別の加算グラフ・日別の問題明細をメイン画面の最下部に移動。集計・保存・同期処理、年度初期設定、ブックマーク、HTML名は変更なし。

既存PortalのJSONバックアップを取得してから、README以外をGitHub Pagesの同一フォルダに上書きコミット。公開後Ctrl+F5で再読込。ローカル版も同じフォルダに上書き。Supabase再設定・ブックマーク再登録不要。PDFとバックアップは公開しない。


---

### 2.8 原資料：README_2.8.txt

出典ファイル：`Study_Portal_Ver2.8_update.zip`

技術資格 Study Portal Ver.2.8
過去問から知識を展開する共通プロンプト（全モード）を強化。類似過去問は同一資格・異資格を合わせて実在確認3～6問目安、混同しやすい数値・条件・法令、周辺知識、応用問題、実務・研究、重要度と色分けを指示。非対応画面は色付き記号＋太字で代替。科目別原本・保存済みプロンプト・旧モード設定を維持。4プリセットを追加。既定は専門知識・資格横断相当（既存設定は保持）。
HTML本体のファイル名、保存キー、URL・分類登録形式、日別履歴、同期処理は変更なし。
バックアップを取得し、README以外をGitHub Pagesの同じフォルダに上書きコミット。公開後Ctrl+F5で再読込。Supabase再設定・ブックマーク再登録不要。個人PDF・バックアップは公開しない。ChatGPTの回答の調査品質・文字色は利用環境に依存します。


---

### 2.8.1 原資料：README_2.8.1_storage.txt

出典ファイル：`Study_Portal_Ver2.8.2_update.zip`

技術資格 Study Portal Ver.2.8.1 — 保存基盤の改善・端末移行ガイド

【重要：今回の更新は、今までと同じフォルダ・同じファイル名で行う】
1. 現在開いている旧版で、右上「バックアップ」を押し、study-portal-backup.json を安全なフォルダに保存。設定・ログイン内の「端末内の退避バックアップを出力」も保存する。ファイルが実在し、サイズが0でないことを確認。保存できない場合は画面を閉じずに相談する。
2. 同じPortalを開く他のタブ・PWA・端末の作業をいったん止める。同期エラーがあるときは未同期の旧版バックアップを特に大切にする。
3. ZIPを展開する。中のHTML、index.html、cloud.js、storage.js（新規必須）、sw.js、manifest.webmanifest、2つのPNGを、現在使用中のフォルダに上書きする。既存PDF・フォルダは削除しない。HTMLのファイル名は「技術資格 Study Portal Ver.2.6.html」のまま。フォルダを新しく作って使い始めない。
4. 旧タブを閉じ、同じHTMLを開く。Ver.2.8.1 と表示され、保存領域の確認・移行中が消えるまで操作しない。画面上部「IndexedDB保存待ちなし」と保存容量を確認。学習履歴・解説数を旧版バックアップと照合する。必要なら同じアカウントで「今すぐ同期」を押す。同期済みを確認する。
5. 不足記録がある場合は旧版の通常バックアップを「復元」で統合する（競合選択画面が出ることがある）。不足がないなら復元不要。失敗時は画面を閉じず、通常バックアップと端末全記録の保全用JSONを出力する。ブラウザの閲覧データ、IndexedDB、localStorageを手動削除しない。

【保存方式】
端末内の学習データ（ゲスト・アカウント・同期基準）と旧退避をIndexedDBに移行します。旧データをトランザクションで保存・読み戻し照合後、同じ内容の旧localStorageキーだけを除去します。既存IndexedDBと異なる旧記録は別に保全します。旧退避の全件はIndexedDBの旧版保全領域に残します。新規自動退避は同一理由・内容を重複保存せず、プロジェクト／ユーザーごと最新5件。新規退避の古い世代は自動整理されるため長期保管はJSON出力してください。接続設定・ログインセッションは従来通りlocalStorage。パスワードはアプリでは保存しません。端末容量やブラウザのデータ消去に依存するため、JSONとクラウド併用を推奨します。実際の容量上限は環境依存。
画面上部でIndexedDBとlocalStorage概算、退避件数、移行件数、保存待ちを確認できます。設定・ログイン→退避一覧で個別JSON出力。端末全記録の保全用JSONは調査・保全用（通常の復元には右上の通常バックアップを使う）。全記録には複数アカウントの学習内容が含まれ得ます。GitHubにアップロードしないでください。

【GitHub Pagesの更新】
同じリポジトリ・同じ公開フォルダに上記8ファイルを上書きコミット（READMEは任意）。ActionsのPagesデプロイ成功を確認、既存の公開URLを開いて再読込。PCでCtrl+F5。iPadのPWAは一度完全に閉じて開き直す。表示バージョンと保存状態を確認する。GitHubには個人用PDF、JSONバックアップ、パスワード、secret/service_roleキーを置かない。SupabaseのSQL変更・新規課金・アカウント再作成不要。

【新しいPC・iPad・スマートフォンに移るとき】
旧端末を手放す前に、同期済みを確認し、通常JSONバックアップを保存。可能なら別端末にも安全にコピー。新端末で同じGitHub PagesのURLを開き（またはローカルファイルを配置）、設定・ログインから同じSupabase Project URL、同じPublishable key（または旧anon key）、同じメールアドレス、同じパスワードを使ってログイン。「今すぐ同期」→「同期済み」を確認し、解説URL・日別記録・分類などを確認。既存のデータベースやユーザーを作り直さない。IndexedDBは端末・ブラウザ・オリジン単位なので、そのまま別端末へ移動しないが、学習データはSupabase経由で同期する。未同期の記録があるときのみ通常JSONから統合する。旧退避一覧、ログインセッション、端末固有の設定は自動同期されない。必要なら旧端末の保全用JSONを安全に保管する。ローカルPDFは別途コピーし、必要なファイル配置やパスを維持する（公開GitHubに置かない）。Chromeのブックマークはブラウザの同期または手動登録で移す。iPadにPWAを入れる場合はSafariの共有→ホーム画面に追加。同一端末でもローカルfile://版とGitHub Pages版の保存領域は別。新端末に学習データが揃うまで旧端末を初期化しない。

【検証の範囲】
JavaScript構文、模擬IndexedDB／localStorage環境で約11MiB・旧退避96件の移行、保存・再読み込み相当、最新5件・重複除外、CAS競合保護、模擬Supabaseでのアカウント移行・同期を確認。実際のWindows Chromeのfile://、iPad、実Supabase、GitHub Pagesの公開は未検証。ブラウザがIndexedDBを許可しない場合は保存と同期を停止してバックアップを促す設計です。


---

### 2.8.2 原資料：README_2.8.2.txt

出典ファイル：`Study_Portal_Ver2.8.2_update.zip`

技術資格 Study Portal Ver.2.8.2

今回の変更：類似過去問を問題として解ける形式にする共通プロンプトの改修。
全モード・科目別保存原本にも適用。原文掲載は転載可能な問題またはユーザー提供資料を優先。外部資料に転載制限がある場合は条件を維持した独自表現と出典URLを使用。
保存・同期・分類登録処理は2.8.1から変更なし。

更新：現在のPortalでJSONバックアップを取得し、全Portalタブを閉じて、同じフォルダに上書きする。GitHub Pages版も同じファイル名でコミットする。Ver.2.8.2と表示されることを確認し、学習記録と同期を確認。Supabase再設定、ブックマーク再登録は通常不要。以前の保存基盤への移行手順はREADME_2.8.1_storage.txt参照。

実際のChatGPT回答内容、実クラウド接続は未検証。


---

### 3.2 原資料：README_3.2.txt

出典ファイル：`Study_Portal_Ver3.2_update.zip`

技術資格 Study Portal Ver.3.2 更新・利用手順

【更新】
1. 更新前のPortalで「バックアップ」と「端末内の退避バックアップを出力」を保存。可能なら同期済みを確認。
2. ZIPを展開し、現在のPortalのフォルダにプログラムを上書き。HTMLの名前は保存領域維持のため従来のまま。別フォルダで開かない。
3. GitHub Pages利用時は同梱のHTML、index.html、cloud.js、storage.js、sw.js、manifest.webmanifest、アイコン2枚を同じ公開フォルダへアップロードしてコミット。JSONや個人PDFは公開しない。
4. 古いタブを閉じて開き直す。必要ならCtrl+F5。Ver.3.2、従来の学習記録、端末保存待ちなし、同期済みを確認。
既存SupabaseのSQL再実行、アカウント再作成、ブックマーク再登録は不要。IndexedDBと既存同期方式を継続。

【追加機能】
・今日の復習：登録済み解説の問題から候補を出す。1/3/7/14/30/60日間隔。最終結果が不正解なら1日、同日最終結果で計算。閲覧のみは正解にしない。従来の自力解答記録も利用。新しい復習結果は独立した取消ボタンで取り消せる。
・ランダム復習：対象一覧からランダムに問題へ移動。既存の過去問リンク・PDFを使って自力解答する。解説本文を勝手に収集しない。
・試験日と計画：日付、開始日、目標数、達成条件を本人が入力。1資格1計画。新規URL登録または自力正解した異なる問題数で達成率・1日必要数を表示。試験日は自動取得しない。
・資格横断：既存ジャンル/論点と今後のAIタグをもとに共通専門分野を抽出。資格別一覧、正答率、評価回数を表示。未評価は未測定。
・暗記カード：新規のSTUDY_PORTAL_METAにtags/cards/laws/practiceを任意追加。従来のSP26一括登録で追加。旧形式も有効。元の分類・URLは上書きしない。カードは手動登録、答え表示、正誤、非表示/復元も可能。AI生成カードは未独立検証。過去の会話本文は自動取得しない。
・法令・規格：AI出力の出題時と確認時の規定、基準日、原典リンクを保存。自動改正監視ではない。実務タグもAIによる提案。
・年間ヒートマップ：日別のURL追加・閲覧・自力解答の異なる問題数。日を押すと従来の日別明細へ移動。日別加算グラフ・問題明細は最下部に維持。

【検証】
Chromium模擬IndexedDB・Supabase環境で起動、旧形式/新形式の登録、重複防止、復習間隔、暗記カード、計画ペース、日別集計、保存、模擬API同期、幅390pxの横幅、JavaScriptエラーを確認。実アカウント・実端末・実GitHub Pagesでは未検証。実際のChatGPTの新形式出力も未検証。


---

### 3.3 原資料：README_3.3.txt

出典ファイル：`Study_Portal_Ver3.3_update.zip`

技術資格 Study Portal Ver.3.3

更新方法
1. 旧版を開いて右上のバックアップを保存。必要に応じ設定内の端末全記録の保全用JSONも保存する。
2. 全端末で旧版のPortalを閉じる。ZIPのアプリファイルを既存フォルダに上書きし、GitHub Pagesを利用する場合は同じリポジトリ・公開先へアップロードしてコミットする。HTMLのファイル名とIndexedDBのデータベース名は従来と同一。
3. Ver.3.3の表示を確認。旧版が残る場合は再読み込み。既存のSupabase設定、SQL、ブックマークは変更不要。
4. 学習履歴を消したい場合のみ、設定・ログイン→全学習履歴を初期化→「全削除」と入力。クラウド版はログイン・オンラインで実施して「同期済み」を確認。他端末はVer.3.3へ更新した後に同期する。
   ローカル／ゲスト記録はアカウント記録とは別のため、利用していた場合はログアウトした状態で各端末・各公開元のローカル版でも初期化する。アカウントとローカルの記録を統合し直さない。
   削除対象: ChatGPT解説リンク、個別問題URL、分類、学習メモ、閲覧・自力正誤・復習記録、日別履歴、暗記カード、横断・法令・実務メタデータ、最近の学習、旧用語辞典。
   保持: Supabase接続・ログイン、共通/科目別プロンプト、表示・学習モード、資格お気に入り、手動問数設定、試験計画、旧退避・保全用JSON。ChatGPTの会話そのものは削除されない。
   初期化世代の異なるJSONの復元・ゲスト統合は停止する。古いアプリを同時使用しないこと。クラウドのサーバー側バックアップや既存の退避ファイルの消去を保証するものではない。

プロンプト変更
- 回答開始前に全添付を資格・科目・年度/回次で照合し、重要な不一致・解消不能な疑義があれば全解説と登録コードを停止し、修正点のみ伝える。問番号だけの相違は同一範囲なら全問を扱う。
- 全資格・モードで弁理士の関連過去問も探索。実問題を確認し関連性が高い問は問題・全小問・条件・図表・答案例・解説を掲載（転載可能範囲）。公式論点は正答と区別。
- 専門用語を2～3段階以上関連展開し、関係・適用条件・違い・実務・類題まで説明する。
- 弁理士（横断学習）を追加。令和6年度を初期値とし、論文の問数は手動指定。受験計画の選択肢には追加しない。年度別の実際の公開科目を公式ページで確認。

検証: Chromium+模擬IndexedDB/模擬Supabaseで、既存機能、旧形式分類、新規初期化、旧世代の再同期による復活防止、初期化後の新規記録、弁理士選択・令和6年初期値、プロンプト生成、スマホ幅を確認。実際のアカウント・ChatGPTの生成結果は未検証。


---

### 3.3.1 原資料：README_3.3.1.txt

出典ファイル：`Study_Portal_Ver3.3.1_update.zip`

技術資格 Study Portal Ver.3.3.1

変更内容：弁理士のみを全資格で必須探索にしていた指示を撤廃。全登録資格を動的に候補として提示し、未登録資格（ビル管等）も探索対象とする。候補一覧は非網羅で、全件検索や特定資格の優先は求めない。関連性・追加学習価値・実在確認を優先する。全学習モード・独自保存プロンプトに適用。弁理士の資格区分はそのまま保持。ビル管等は検索候補のみで、左側の資格一覧には追加しない。

維持：事前照合ゲート、原文転載可能な類似問の問題形式・解説、専門用語の芋づる展開、重要事項色分け、分類登録、履歴、IndexedDB、Supabase同期、初期化機能、試験計画。保存データやSQLの変更なし。

更新：バックアップを保存し、既存フォルダへアプリファイルを上書き。GitHub Pagesを利用する場合は同じ公開先へアップロードしてコミット。HTML名は従来どおり。Ver.3.3.1の表示を確認。旧版なら再読み込み。追加課金、SQL再実行、ブックマーク再登録は不要。履歴初期化は実行しない限り行われない。

検証範囲：JavaScript構文、候補一覧生成、旧必須指示の除去、既存保存関連ファイルの同一性、ZIPのUTF-8ファイル名。実際のChatGPT回答品質・ブラウザ・Supabase同期は未検証。


---

### 3.3.2 原資料：README_3.3.2.txt

出典ファイル：`StudyPortal_332.zip`

技術資格 Study Portal Ver.3.3.2

問題カード：先頭の登録済みChatGPT解説を新しいタブで開き、従来の閲覧記録に1回加算。未登録は選択のみ。問番号入力・前問／次問は従来どおり選択のみ。黄色下枠と*を廃止し、未閲覧／閲覧済みを文字表示。4テーマ・モバイル対応。

更新前にバックアップを保存。既存フォルダとGitHub Pagesの公開先へ同名ファイルを上書きし、コミット。HTML名は変更しない。Supabaseやブックマークの再設定不要。保存・同期・プロンプトの仕様は維持。


---

### 3.3.3 原資料：README_3.3.3.txt

出典ファイル：`StudyPortal_333.zip`

技術資格 Study Portal Ver.3.3.3

【更新】
念のためJSONバックアップを出力。ZIPを展開し、現在のフォルダに同じファイル名で上書きし、GitHub Pages利用時は同じファイルを上書きコミットしてください。データベース、Supabase設定、既存の分類ブックマークは変更不要です。旧版のタブを閉じ、Ver.3.3.3を確認してください。

【iPadの白画面対策】
登録済み解説の問題カード・解説一覧のリンクは、JavaScriptのwindow.openから通常のHTMLリンクに変更。iPhone/iPadのホーム画面追加版では同一コンテキストの外部遷移（target=_self）、PCや通常ブラウザでは新規タブ。閲覧記録を先に端末保存へ渡し、再描画を遅延し、復帰時にも更新します。全解説ライブラリは閉じているとき描画しません。Service Workerの登録・キャッシュへのフォールバックを修正しました。
白画面が残った場合は、ホーム画面のアイコン自体を削除せず、アプリ切替画面でPortalを終了して再起動してください。Safariで公開URLを直接開くことも回避策です（ホーム画面版とSafari版で保存領域が異なる場合は同じアカウントへログインして同期を確認してください）。保存データの消去はしないでください。

【回答冒頭への移動】
新規解説のプロンプトは、照合成功後に「学習解説・ここから回答」の見出しを最初に出す指示を追加。既存リンクを変更せず、開くときにテキストフラグメントを付加します。既存の解説は「事前照合結果」の見出しがあれば移動を試みます。ChatGPTの動的読み込みやネイティブアプリ側でフラグメントが無視されることがあり、移動は保証できません。Web版で使える補助ブックマークレット「回答の先頭へ」もPortalに追加しています。iPadではSafariでブックマークを作成し、Portalの「コードをコピー」で得たコードをブックマークのURL欄へ貼り付け、ChatGPTのWeb版でそのブックマークを選びます。アプリ版では利用できません。既存の解説URLや閲覧履歴キーは書き換えません。

【検証範囲】
Chromiumの模擬iPad環境と模擬保存を使い、ネイティブリンクの生成、1回の閲覧加算、遅延描画、復帰後の選択状態、プロンプトを確認。実際のiPad・ChatGPT・Supabase・GitHub Pagesは未検証。白画面の根本原因は実機未確認のため断定できません。


---

### 3.4 原資料：README_3.4.txt

出典ファイル：`StudyPortal_34.zip`

技術資格 Study Portal Ver.3.4

【アップデート】
1. 現在使用中のPortalの「バックアップ」でJSONを保存。同期中なら同期済みを確認。
2. 他端末・他タブで開いている旧版Portalを閉じる。
3. ZIPを展開。以前と同じフォルダへ上書きする（HTMLファイル名は変更しない）。
4. GitHub Pagesを利用する場合は同じファイルをリポジトリの公開フォルダにアップロードしてコミットする。paper.jsを必ず含める。
5. PC/iPad/iPhoneでVer.3.4表示と既存記録・同期を確認する。キャッシュ反映に時間がかかる場合は開き直す。ブラウザの保存データは削除しない。
6. 論文探究用に、3.4対応の共通ブックマークを登録する。旧ブックマークは資格学習には引き続き使用できるが論文コードは認識しない。既存のSupabase接続設定・SQL・アカウントの再作成は不要。

【資格学習の変更】
・技術士一次：基礎・適性と全20技術部門。従来の7科目の名前・添字・保存キーはそのまま。
・技術士二次：全21部門、一般20部門の69選択科目。必須Ⅰ・選択Ⅱ-1、Ⅱ-2、Ⅲを独立した科目キーとして登録（合計229区分）。総合技術監理の必須択一・記述を登録し、総監の選択は対応する一般部門と同一問題なので重複作成しない。令和元年度～8年度、既定は令和6年度。問題数は現行形式のナビ用目安。実際の区分・番号は年度別冊子を照合する。二次の登録コードqは区分末尾の整数。例：Ⅱ-1-3なら3。公式問題一覧から選ぶ。
・資格・科目別理解度：登録問題数・登録済み解説URL件数を追加。解説確認／学習完了／自力正解経験ありは解説が登録された問題を分母とし、自力正答率は従来どおり全試行が分母。
・日別明細：現在の資格が初期フィルター。すべて／任意資格に切替。日別CSVは全件のまま。
・日別加算：横軸日付、縦軸問題数。全資格の登録・閲覧と期間内活動のある資格別の折れ線を表示。資格別は登録／閲覧／両方の選択、凡例で表示非表示を切替。日付で明細へ。

【論文探究の使い方】
1. 上部の「論文探究」→学問分野→新規探索（既定5件）。プロンプトをコピーしてChatGPTへ送る。実際の文献調査はChatGPT側で実施する。
2. 返答末尾の STUDY_PORTAL_PAPER_META を、共通ブックマークで会話URLと結合して登録欄へ貼る。コードのみ、手動URL入力も可能。候補登録では詳細解説URLは登録されない。
3. 登録済み論文の「詳細解説プロンプト」で生成した指示をChatGPTへ送る。対象IDを保った解説コードと会話URLを登録。同一論文の行が更新される。
4. 学習完了・自力説明可能は本人がボタンで記録。候補登録、詳細解説、閲覧、完了を区別する。
5. キーワード・知識マップ・研究史・暗記カードは折りたたみ式。探索10方式、フィルター・分野追加・編集・別版関連付け、日別履歴・折れ線・ヒートマップあり。

【保存】
既存のアカウント別JSONスナップショットに paperStudy={items,fields,events,aliases,reviews} を追加。旧データは空の論文領域として読み込む。新規SQL不要（既存のJSON保存方式を利用）。storage.jsは旧版と同一。論文本文・PDFは保存せずURLとメタデータを保存。全資格学習履歴初期化は論文記録を消さない。論文は個別削除（履歴維持）。既存のバックアップ・復元に含む。

【確認・制約】
Chromium上にHTMLを直接ロードし、模擬保存環境で動作を検証。22一次科目、229二次区分、資格別折れ線と表、候補登録、重複拒否、詳細解説追加、キーワード、SVGマップ、カード正誤、JSON再読込、幅390px、旧キー維持、クラウドJSの正規化・別論文同時追加のマージ、資格初期化時の論文保持を確認。JS構文検査済み。実際のURLへのブラウザ遷移は検証環境のポリシーで拒否され、実IndexedDB・Supabase・GitHub Pages・iPad復帰・ChatGPTのDOMと文献生成は実機未確認。
文献の実在性・引用の正しさはChatGPTの調査結果と原典で利用者が確認する。登録時は形式・識別子・重複を検査するがオンラインで独立検証しない。別端末が異なる識別子で同じ論文を同時登録した場合は重複が残る可能性がある。同じDOI等には同じ安定IDを使用する。異版の自動統合、外部文献APIとの直接接続、全学問の習得率の自動推定、論文演習のChatGPT会話URL専用保存、論文の自動引用検証は未実装。学習カードと個別論文の詳細解説URL登録は利用可能。復習対象は未閲覧または直近活動から7日以上の簡易判定。探索候補件数は最大10件、登録は一括20件まで。全文・図表の転載は原典の条件に従う。ChatGPT内スクロールは外部サイトの制約で保証しない。

【ファイル】
技術資格 Study Portal Ver.2.6.html：本体（ファイル名維持）
paper.js：論文探究（新規）
cloud.js：論文領域正規化・同期互換・入力保護
sw.js：キャッシュ更新、paper.js追加
index.html：入口のバージョン更新
storage.js、manifest.webmanifest、icon-192.png、icon-512.png：既存版と同一


---

### 4.0 原資料：README_4.0.txt

出典ファイル：`StudyPortal_40.zip`

技術資格 Study Portal Ver.4.0 — 更新・操作ガイド

【最初に】
Ver.3.4の既存ソースから改修しました。GitHub Pages・PWAの既存のURLと端末保存領域を維持するため、HTMLのファイル名は「技術資格 Study Portal Ver.2.6.html」のままです。画面のバージョン表記は4.0です。

1. 旧版の「バックアップ」でJSONをダウンロードし、未送信の学習記録がある場合は同期済みを確認する。
2. PC、iPad、iPhoneの旧版Portalを閉じる。別端末が旧版のまま書き込まないようにする。
3. ZIPを解凍し、以前と同じフォルダのプログラムを上書きする。GitHub Pagesを使う場合、同じリポジトリの公開対象フォルダにHTML・JS・CSS・manifest・アイコンを全て上書きしてコミットする。特に portal4.js / portal4.css / practice-data.js は新規ファイル。バックアップJSONや個人のPDFはGitHubにアップロードしない。
4. GitHub Pagesの公開処理完了後に再読み込みし、Ver.4.0を確認する。PCはCtrl+F5。iPadで古い表示が残る場合はアプリを終了して再起動、必要ならSafariで公開URLを開く。保存データやホーム画面アプリは削除しない。
5. 学習履歴・論文・クラウド同期の状態を確認する。新しい共通ブックマーク（4.0）を再登録する。旧3.4のブックマークは資格と論文に使用可能だが実務コードには非対応。
6. SupabaseのSQL追加・アカウント再作成は不要。従来のIndexedDB名とクラウドJSON同期を維持する。実際のアカウントでの同期は未検証なので旧版のバックアップを保管する。

【共通登録】
ChatGPTで解説を作成→ブックマークを1回押す→Portalに戻り「クリップボードから自動登録」。許可されない場合は共通欄に貼り付け「自動判別して登録」。旧個別入力欄も分類コード付きなら他資格への登録が可能。URLだけなら従来の個別手動登録欄を使用する。生の資格METAコードのみでは分類だけが登録され、会話URLの推測は行わない。
対応：SP26 / SP34 / SP40結合形式、STUDY_PORTAL_META、STUDY_PORTAL_PAPER_META、STUDY_PORTAL_PRACTICE_META。論文詳細・実務詳細は会話URL必須。新規探索URLと詳細解説URLは別扱い。未確認または空のrows、不明なscopeは拒否。登録の後は対象に切り替えるがChatGPTを勝手に開かない。自動移動OFF可。複数問の場合は先頭へ移動。
直前取り消しは同じ端末・同じセッションの直近の変更1回分に対応。対象に別更新や利用記録がある場合は取り消しを拒否する。別タブ競合や実クラウドへの反映は従来の競合管理に依存。全体バックアップの巻き戻しではない。保存に失敗した場合はバックアップを取り、同期状態を確認する。

【論文探究・UI】
指標を主要4項目と折りたたみの活動指標に整理。論文単位で日別履歴をまとめ、キーワードは展開表示。最初は10論文。日付・分野・活動・探索方式・論文名で絞り込み。分野別一覧は登録/解説/完了/率/最終学習日を表示し並べ替え可能。日別・累積折れ線、7/14/30/90/365日、系列表示切替、日別明細への移動、月・曜日・凡例付きヒートマップ。論文の分野別系列は登録実績上位12分野（絞り込み可能）。資格・実務と重ねる場合も別系列。ヒートマップはモードを切り替えて表示する。
資格学習の既存グラフも日別/累積・年間を追加し、ヒートマップに資格選択を追加した。既存の問題履歴を保つ。

【自治体電気職実務】
448の初期学習候補、12の模擬工事、16のトラブル演習。候補は正式な吹田市書類であることを保証するものではない。47件に公式掲載ページ情報を付与（同一ページ内の個別資料を含む）。個別PDF/Excelの全内容や適用版の確認ではない。ほかは「未確認」。公開情報と架空教材のみを利用し、内部資料・予定価格・個人情報・施設の機密情報は登録や送信をしない。
分野・配属タグ・状態・検索から教材を選び、解説・作成/審査演習・関連探索のプロンプトを生成する。登録コードを共通欄で読み込む。公式URLが確認できないものはリンクを無効表示。実際に学習した後に自己評価、学習完了、演習実施を記録する。プロンプト生成を演習完了とは数えない。教材情報の編集・非表示、学習メモ・お気に入り、参考工程チェックリスト、登録・解説・閲覧・演習の折れ線、年間ヒートマップ、分野・配属別集計に対応。関連資格問題は登録済みの分類・論点との文字一致を使った簡易抽出。資格側からも関連する登録済み実務教材へ移動可能。関連性の厳密な判断は利用者が行う。

公式掲載ページ確認先（2026-12-06）：
国土交通省 電気設備見積標準書式 https://www.mlit.go.jp/gobuild/mitsumorisyosiki_setubi.html
国土交通省 見積標準書式改定 https://www.mlit.go.jp/gobuild/kijun_touitukijyun_s_mitumori_syosiki.htm
国土交通省 内訳書標準書式 https://www.mlit.go.jp/gobuild/kijun_touitukijyun_s_utiwakesyo_syosiki.htm
吹田市 工事・コンサル契約関連様式 https://www.city.suita.osaka.jp/sangyo/1017983/1018017/1004097.html
吹田市 工事成績評定要領 https://www.city.suita.osaka.jp/sangyo/1017983/1017986/1018027/1004157.html
国交省の基準が市のすべての工事に適用されるわけではない。契約条件・発注図書・所管の基準を確認する。

【プロンプト】
資格横断は特定資格を必須・優先とせず、通常の同一資格・異なる資格の類似過去問項目へ統合。弁理士の専用項目を出さない。保存済み原本は消去せず、生成時に典型的な旧優遇指示を除去し、共通指示で禁止する。任意の独自表現を完全に識別することやChatGPTの出力を保証することはできない。弁理士の資格一覧・学習記録は保持する。事前照合、色分け、芋づる式展開、類似問の出典・本文（転載条件に従う）、問題と解答の分離を維持する。

【データ構造と変更ファイル】
HTML本体：共通入力、自治体実務モード、プロンプト、旧ブックマーク拡張、フィルター
portal4.js：共通登録・差分取り消し、論文進捗描画、共通検索、実務機能
portal4.css：レスポンシブUI
practice-data.js：初期候補（固定カタログ、端末ごとの重複保存はしない）
cloud.js：practiceStudyを既存の同期・正規化に追加、入力保護、アカウント切替時の登録履歴クリア
index.html / sw.js：4.0表示とキャッシュ、新規アセット
paper.js / storage.js / manifest / icon：従来版を同梱（変更なし）
実務の編集・学習記録は practiceStudy.items、活動は practiceStudy.events、プロジェクト自己記録は practiceStudy.projects に格納。既存の records / answers / dailyActivity / paperStudy / v15 を保持。資格全履歴初期化で論文・実務は消さない。同期は既存JSONの三方向マージを使い、新規SQL不要。

【確認済み（Chromiumの模擬環境、実ネットワーク・ストレージを模擬）】
起動時エラー0、別資格への複数問登録、空・不正scope拒否、URL重複防止、直前差分取り消しと後続変更時の拒否、旧個別欄からの自動振分、模擬クリップボード直接登録、自動移動OFF、暗記カード保持、論文候補重複防止と詳細解説登録、実務解説登録・プロジェクトチェック、グラフ・ヒートマップ、再描画/模擬保存からの復元、旧データ正規化、三方向マージで論文・実務の別IDの変更が統合、資格初期化から論文・実務が保護されること、3モード×6画面幅（320/375/390/768/1024/1440px）のページ全体横はみ出しなし、JS構文、ZIP CRC・UTF-8。

【未検証・未実装／簡易実装】
実際のSupabase認証・RLS・端末間同期、実IndexedDB永続化、iOS Safari/PWA復帰、ChatGPT実画面でのブックマーク取得/テキストフラグメント移動、実クリップボード許可、全4テーマ・全画面の要素重なり、オフラインSWのネットワーク動作、数万件規模の性能ベンチマークは未検証。保全のため更新前バックアップ推奨。
実務書類の全件公式照合・個別ファイルリンク・版履歴自動管理・全属性の整備、精密な関連判定、レーダーチャート、工事ごとの個別数値シナリオの自動保存、実務分野別グラフの詳細系列、全画面の高度な仮想スクロールは未完成。プロジェクトはプロンプトと自己記録の参考工程、実務の非表示は履歴保全型。新規データを確認済みとする場合もAIからの登録情報であり、利用時に原典再確認が必要。


---

### 4.0.1 原資料：README_4.0.1.txt

出典ファイル：`StudyPortal_401.zip`

技術資格 Study Portal Ver.4.0.1
UI・グラフ・アイコン修正版

■変更
・資格学習で左の資格一覧とメイン領域が同じ高さから始まり、共通教材登録と下のカードの左右が揃います。論文・実務も同じメイン幅に統一。
・3モードの年間ヒートマップ：月名の改行防止、曜日・マスの整列、未来日、選択日、凡例、日付の件数表示。狭い画面ではヒートマップ内だけ横スクロール。
・学習分析ダッシュボードに残っていた14日間の横棒を折れ線へ。既存の日別加算、資格別、論文、実務の折れ線も共通描画方式に統一。横軸日付、縦軸件数。日付選択と系列切替。集計の定義は維持。
・資格名の折り返し、カード・フィルター・表の整列、実務の未記録表示を改善。
・採用済みの緑の研究マスコットの192px・512px PNGを同梱。ヘッダー、favicon、PWA用。manifestのアイコンURLを更新し、角丸済みの画像のためmaskable指定は外しました。
・Service Workerキャッシュを4.0.1へ更新。

■更新方法
1. 旧版のバックアップJSONを保存し、全端末で旧版を閉じる。
2. ZIP内ファイルを既存フォルダに上書き（HTMLのファイル名を変更しない）。
3. GitHubへ同じファイルをアップロードしてコミット。PNG2つ、manifest.webmanifest、sw.jsも必ず更新。
4. 公開ページを開き、Ver.4.0.1を確認。必要なら再読み込み。
5. 学習記録と同期状態を確認。
既存のSupabase設定・SQL・ブックマーク再登録は不要（Ver.4.0の共通登録用ブックマークを使用している場合）。
ホーム画面アイコンはOS側キャッシュで反映が遅れる場合があります。アプリ削除・サイトデータ削除は行わないでください。

■検証
Chromiumの模擬保存環境：3モード×6画面幅（320/375/390/768/1024/1440px）でページ横はみ出しなし。3モードの共通教材登録、複数問題登録、重複防止、取り消し、旧登録欄、論文・実務登録、模擬再読み込みを確認。
実機iPhone/iPad、実Supabase同期、実IndexedDB永続保存、ホーム画面アイコンの実際の反映は未検証。cloud.js、storage.js、paper.js、practice-data.jsはVer.4.0と同一。


---

### 4.0.2 原資料：README_4.0.2.txt

出典ファイル：`StudyPortal_402.zip`

技術資格 Study Portal Ver.4.0.2

■変更
・科目ごとの年度・回次プルダウンに、ChatGPT解説URL登録済み問題数／全問題数を表示。複数URLは同一問題なら1問。無効URLは除外。登録・削除・取り消し・科目変更・再描画時に更新。
・全問題数はPortalの既存設定値（目安を含む）。未確認の場合は分母を推測せず「総数未確認」と表示。設定範囲外の既存解説も別記し、既存データは削除しない。
・問番号の数値入力欄を廃止。問題カードと前問・次問で選択。総数未確認の科目も前問／次問で選択でき、教材で大問数を確認して登録すれば全カードを表示。
・科目・年度の2列配置（狭い画面は1列）。旧版のグラフ・ヒートマップ・緑色アイコンを維持。
・キャッシュを4.0.2へ更新。保存方式、データ構造、同期コード、ブックマークレットは変更なし。

■更新
旧版でバックアップJSONを保存し、全端末の旧版を閉じてからZIPを展開。既存フォルダの同名ファイルに上書きし、GitHubへコミット。HTML名は変更しない。公開ページで4.0.2を確認。必要なら再読み込み。Supabase再設定、SQL、ブックマーク再登録は不要（4.0用利用時）。

■検証
Chromium模擬保存環境で、年度・科目別集計、同一問複数URLの重複除外、無効URL除外、削除、共通登録と取り消し、総数未確認、前問・次問、大問数設定、4テーマ×4画面幅（320/390/768/1440）、JSエラーなしを確認。実機iPhone/iPad、実Supabase同期は未検証。既存データに対する変更操作はしていない。


---

### 4.0.3 原資料：README_4.0.3.txt

出典ファイル：`StudyPortal_403.zip`

Study Portal Ver.4.0.3

・資格・科目別の理解度と自力正答率の「解説登録問題数」がボタンになりました。押すと表のすぐ下に対象科目の登録済み問題のみを全年度分表示します。
・年度／回次別、問番号順で整理し、ジャンル・出題論点・解説件数・閲覧回数を表示します。カード押下で先頭のChatGPT解説を開き、複数解説は「他の解説」から選択できます。
・0件はボタンになりません。閉じる操作で一覧を畳めます。既存の集計範囲に従い、データは別途複製しません。
・既存のリンク遷移・閲覧記録処理を再利用。保存・同期・登録コード・アイコンは変更なし。

更新：バックアップを保存し、ZIPを展開して現在のフォルダとGitHubに上書き・コミット。HTMLのファイル名は変更しないでください。Supabase再設定・SQL・ブックマークレット再登録不要。


---

### 4.0.4 原資料：README_4.0.4.txt

出典ファイル：`StudyPortal_404.zip`

Study Portal Ver.4.0.4

変更：共通教材登録欄にURL＋分類を一括コピーするブックマークレットとコードコピーを集約。資格と論文の個別登録欄の重複リンクを廃止。過去の解説用分類指示、回答先頭移動用ブックマークレット、従来の手動登録は維持。

更新：現行版でJSONバックアップを保存し、同名ファイルを既存フォルダ・GitHubリポジトリに上書きしてコミット。Ver.4.0.4を確認してください。保存領域・SQL・Supabase設定は変更なし。既存Ver.4.0対応の登録用ブックマークレットのコードは同一なので再登録不要。未登録なら共通教材登録欄のリンクをPCのブックマークバーへドラッグ。ChatGPT Webの回答画面で実行し、Portalの「クリップボードから自動登録」を押す。自動取得・貼り付け権限が拒否された場合は結合データの手動貼り付けを利用。

実機のiPad/iPhone・ChatGPT実画面・Supabase接続は未検証。保存データは削除しないでください。


---

### 4.0.4 原資料：README_4.0.4.txt

出典ファイル：`StudyPortal_405.zip`

Study Portal Ver.4.0.5

変更：共通教材登録欄にURL＋分類を一括コピーするブックマークレットとコードコピーを集約。資格と論文の個別登録欄の重複リンクを廃止。過去の解説用分類指示、回答先頭移動用ブックマークレット、従来の手動登録は維持。

更新：現行版でJSONバックアップを保存し、同名ファイルを既存フォルダ・GitHubリポジトリに上書きしてコミット。Ver.4.0.5を確認してください。保存領域・SQL・Supabase設定は変更なし。既存Ver.4.0対応の登録用ブックマークレットのコードは同一なので再登録不要。未登録なら共通教材登録欄のリンクをPCのブックマークバーへドラッグ。ChatGPT Webの回答画面で実行し、Portalの「クリップボードから自動登録」を押す。自動取得・貼り付け権限が拒否された場合は結合データの手動貼り付けを利用。

実機のiPad/iPhone・ChatGPT実画面・Supabase接続は未検証。保存データは削除しないでください。


---

### 4.0.6 原資料：README_4.0.6.txt

出典ファイル：`StudyPortal_406_UTF8.zip`

Ver.4.0.6
4.0.5のZIPのUTF-8ファイル名と起動時の欠落関数を修復。4.0.4を基に余白調整と実務の解説一覧を再実装。
既存のバックアップを取得して、全ファイルを同名で上書きしてください。旧版のデータ、SQL、ブックマークレットは変更不要。
起動HTML名：技術資格 Study Portal Ver.2.6.html（変更しない）


---

### 4.0.7 原資料：README_4.0.7.txt

出典ファイル：`StudyPortal_407_UTF8.zip`

Study Portal Ver.4.0.7
共通教材登録のJSON・URL解析を修正。SP26/SP34/SP40結合形式、各METAコード＋会話URL（前後いずれも）、URL別欄に対応。論文・自治体の詳細解説は1教材と実在する形式の会話URLが必要。URLの実在性・アクセス権は未検証。資格の分類のみ・候補探索は従来通りURLなし可。自治体詳細解説は既存IDを厳密に照合し、同名別IDに誤登録しない。
更新前にJSONバックアップ。ZIPを解凍し、同名ファイルを上書きしてGitHubにコミット。HTML名は変更しない。旧共通ブックマークレットを新しい「URL＋分類を一括コピー」で置き換える。設定・SQL・保存スキーマの変更なし。データ削除不要。

検証：Chromium模擬環境で33項目、ページ実行エラーなし。保存アダプターとChatGPT DOM・クリップボードは模擬。実際のHTTP起動は環境制限で不可、GitHub Pages・IndexedDB実保存・Supabase実接続・実機未検証。


---

### 4.0.8 原資料：README_4.0.8.txt

出典ファイル：`StudyPortal_408_UTF8.zip`

Study Portal Ver.4.0.8（仮想OJT・実務先取り学習）

■ 更新概要
Ver.4.0.7の共通登録と保存・同期を維持。旧初期候補448件を残し、設備・実務テーマ103件、架空の継続案件12件×5工程60件、既存模擬工事12件・トラブル16件の登録用教材28件を追加（合計639件）。すべて学習用候補・架空案件であり、吹田市の正式採用設備、内部手順や実績ではありません。
仮想OJT：配属分野、案件、工程・時期、難易度、時間、対話型／一括解説を指定。前工程の登録済み引継ぎを次工程のプロンプトに反映。工程の学習完了は利用者が記録。教材ごとに書類・設備・設計計算・積算・故障・模擬工事等の重点を変える。ChatGPTで実際の公開資料検索、図面・記入例・架空業務場面、上司・業者との会話、演習・模範解答を生成するための指示を出力。アプリ自体がAIやWeb検索を実行するわけではありません。
個別教材：登録解説のカード、閲覧記録、名称変更・個別リンク削除、元の会話から情報補完、根拠と確認状態の区別、情報が異なる場合の採用／維持、未確認管理項目の折りたたみ、追加の自己評価、復習フィルター。旧版の閲覧記録で個別リンクを特定できないものは教材全体の履歴として保持。

■ 更新方法
現行版でJSONバックアップを保存し、ZIPを解凍して既存GitHubリポジトリの同名ファイルに上書き・コミット。HTMLファイル名「技術資格 Study Portal Ver.2.6.html」は意図的に維持。Ver.4.0.8表示を確認。Ver.4.0.7対応のブックマークレットは再登録不要。以前のものしかない場合は共通教材登録欄から登録してください。SQL再実行・Supabase再設定・履歴初期化は不要。クラウド保存・同期のコード、既存初期データ、論文コード、アイコンは変更なし。更新後の実データを確認してから利用してください。旧ファイルやブラウザデータを無条件に削除しないこと。

■ テスト
Chromium模擬環境：旧版登録回帰33項目、新機能16項目（このうち表示テストは3モード×4テーマ×6画面幅=72パターン）、ページ例外なし。全JavaScript構文、HTMLインラインスクリプト構文、manifest JSON、旧ファイル同一性、ZIP整合・日本語ファイル名UTF-8フラグを確認。テスト内容はTEST_4.0.8.txt。保存アダプター、ChatGPT DOM、クリップボードは模擬。HTTP起動試験は実行環境によるERR_BLOCKED_BY_ADMINISTRATORで未完了。GitHub Pages実公開、実IndexedDB更新・保存、実Supabase同期、Service Worker実更新、iPhone/iPad実機、実ChatGPTでのプロンプト回答品質は未検証。本人の保存データ・クラウドにはアクセスしていません。

■ 残る制約
追加初期候補のすべての原典・工事実績を個別照合していません。公式情報はChatGPT回答で調査し、根拠を登録する方式。登録情報は独立した公式確認を保証しません。自治体実務の実際の指示、権限、安全判断、設備操作は所属先の正式手順を優先。配属未定・組織名の一部は学習上の分類。18学習領域を独立した画面18個にするのではなく、既存分類と学習種別・案件・工程で扱う設計。季節・年度内の時期は工程ごとの設定で、自由指定の独立欄ではありません。関連資格・設備は登録されたタグや既存関連教材への導線を利用。独自のAIチャット、実務資格の認定、完全な資料ライブラリは実装していません。


---

### 4.0.9 原資料：README_4.0.9.txt

出典ファイル：`StudyPortal_417_UTF8.zip`

技術資格 Study Portal Ver.4.0.9 — 仮想OJT・案件共有台帳

■ 今回の目的
既存12案件×5工程を、別々のChatGPT会話でも一貫した架空工事として学習する。Ver.4.0.8の639教材候補、既存ID、登録URL、学習履歴、3モード、自己評価、旧登録コードを維持する。

■ 操作
1. 自治体実務 → 仮想OJTで案件・工程を選択。
2. 「案件共有台帳（架空）」の「選択工程の入力条件」を確認。「案件全体の最新状態」は後工程を含む別表示。
3. 「この工程のOJTを始める」で新規ChatGPT会話にプロンプトを貼る。前工程の数値・単位・対象範囲・根拠・成果物・未確定事項を構造化して渡す。
4. ChatGPTの回答末尾の STUDY_PORTAL_PRACTICE_META を従来のブックマークレットで取得し、共通教材登録。従来と同じ結合形式で、ojtLedger だけ追加。
5. 台帳の「引継ぎ登録済み」を確認する。学習完了は本人の自己評価で別に記録する。
6. 次工程を選択し、新規会話で続ける。

■ 既にVer.4.0.8で解説登録した工程
解説リンクや学習状態を変更せず、台帳内の該当工程を開き「引継ぎを補完／再照合」を押す。生成されたプロンプトを元の登録済みChatGPT会話に貼る。元の回答に含まれる条件・成果物を抽出させる。末尾の登録コードを同じ会話URLと登録する。同一URLは重複追加しない。旧要約しかない場合は「未登録」と表示し、構造化済みとは扱わない。前工程に未登録・暫定・再照合がある場合、次の工程を始める前に警告する。明示確認で暫定学習は可能。前工程が補完・改訂されれば古い後工程は「再照合が必要」と表示する。再照合は最新の前工程データを基に行い、元の回答にない値を確定しない。必要に応じ新規解説を作る。

■ 台帳仕様
既存 practiceStudy.items の各OJT工程レコードに ojtLedger を加える方式。新しいストレージキーやSQLは不要。案件共有台帳は各工程のデータから再構成する。固定の架空条件はテキストで全案件に継承し、一部の明示数値・仕様を構造化して固定。前工程の数値と成果物を登録時の版識別子で結びつける。別の版を前提とする新規登録を拒否する。前工程の条件変更は旧値・旧単位・理由を照合する。単位・対象範囲の変更は同一キーで禁止。工程を更新するときは旧版を履歴として保全。既存解説URLや履歴は消さない。共通登録取り消しの対象に含む。
条件は工程あたり最大60件。成果物は12件まで、1件12,000文字、合計30,000文字まで。未確定事項は最大40件。制限超過は明示エラー、切り捨て保存しない。成果物は文字・表・計算式などのテキストを保持し、コピー可能。元のPDF・Excel・CAD等のバイナリ保管ではない。元回答の全文も自動取得しない。
照合は所定の共通キーの同じ単位・対象範囲の値について実施する。設計↔積算数量、設計↔施工数量、施工↔検査数量、予算↔設計工事費、当初契約＋変更↔最終契約、設計↔施工仕様文字列。新たな不一致は説明がなければ拒否、理由付き登録も確認を要し、照合結果は要確認のまま表示する。比較条件が異なる場合は未照合。入力確認として代表的なキーの不足を警告する。全項目が正しいこと、計算の正確性、法令適合、資料の網羅性、実務での正式な決裁を保証しない。異なるキーで表した同義項目や意味的な仕様一致、全ての単位換算、原典の確認は自動検証しない。版識別子は内容の変化を検出するための非暗号学的チェックであり、電子署名ではない。

■ 更新手順
現行版でバックアップJSONを保存し、ZIPを展開、GitHubの同名ファイルに上書き・コミット。HTML名「技術資格 Study Portal Ver.2.6.html」は維持。Ver.4.0.9を確認。Ver.4.0.7以降の共通登録用ブックマークレットは変更なし。Supabase再設定・SQL再実行・履歴初期化は不要。SWキャッシュ名更新済み。起動やアイコン反映が遅い場合は再読み込みし、ブラウザ保存データを削除しないこと。

■ 検証・制約
TEST_4.0.9.txt参照。模擬Chromiumでテスト用データを使用。実GitHub Pages、IndexedDBへの実保存、Supabaseとの実同期、Service Workerの実更新、iPad/iPhone実機、ChatGPT実回答の精度は未検証。本人の保存データにはアクセスしていない。storage.js / cloud.js / paper.js / practice-data.js / アイコンは4.0.8 ZIPとバイト同一。実際の職場の情報管理規程を守り、公開資料と架空学習用データのみを扱う。吹田市の内部資料・非公開設備情報・予定価格・個人情報等を登録しない。


---

### 4.1.0 原資料：README_4.1.0.txt

出典ファイル：`StudyPortal_417_UTF8.zip`

Study Portal Ver.4.1.0 — 認知・記憶トレーニング

Ver.4.0.9の資格学習・自治体実務・論文探究・登録・仮想OJT案件台帳を維持し、4つ目の「認知・記憶」タブを追加。

■ 練習
数字順唱、逆唱、短文復唱、架空の業務指示の再現、説明の要点・Teach-back、単語の間隔想起（初回の翌日、成功後3・7・14日、失敗後翌日）。数字は入力一致で採点、その他は自己採点。数字・短文・業務指示は2回連続成功・失敗で難度を調整。練習日数・本日回数・復習期限・課題ごとの直近10回・直近20件を記録。散歩用の音声モードプロンプトも収録。

■ 保存
記録はブラウザのlocalStorageの専用キー。既存の資格・OJTのデータ構造を変更せず、クラウドに送らない。既存の共通バックアップ・同期対象外。専用JSONエクスポートあり（この版はインポート未対応）。同一ブラウザ・同一オリジン内で保持される。端末のブラウザデータ消去で失われる。マイク・音声認識なし。端末内日本語音声が取得できない場合は文字提示に切り替える。音声モードは別途ChatGPT上で利用し、練習履歴の自動取り込みはない。健康情報や職場の内部情報は入力しない。

■ 更新
既存Portalでバックアップを取り、ZIPを展開し同じGitHub Pagesリポジトリへ上書き・コミット。HTMLファイル名は従来どおり。新規memory.jsも必ず追加する。Supabase設定、SQL、既存データ初期化、ブックマークレット変更は不要。SWキャッシュ更新。表示に旧版が残る場合は再読み込み（ブラウザデータ削除は不要）。

■ 注意
医学・認知心理学研究を参考にした独自練習であり、標準化された検査・診断・治療ではない。難度・音声と文字・自己採点と入力一致を混同しない。練習成果の実務への転移、1か月での改善を保証しない。簡単な復唱困難が続く場合は早期受診、突然の言語異常や麻痺などは119。研究リンクはアプリ内に掲載。

■ 検証
JavaScript構文検査を実施。ブラウザ起動後のページへのアクセスは実行環境の制限で拒否されたため、統合動作・実機音声・GitHub Pages・Supabase・PWA更新は未検証。既存利用者データにはアクセスしていない。


---

### 4.1.1 原資料：README_4.1.1.txt

出典ファイル：`StudyPortal_417_UTF8.zip`

Study Portal Ver.4.1.1 — 認知・記憶：課題別の根拠表示

6課題それぞれに主に使う認知機能、医学・認知心理学的な意味、期待できる練習上の効果、実務応用、取り組み方、限界、原典リンクを表示。課題選択に連動。既存の練習ロジック、採点、保存キー sp410.memory.local.v1、同期設定を維持。
更新はZIP内のファイルを同じリポジトリに上書き。事前バックアップ推奨。データ削除・SQL再実行は不要。
医学的診断・治療ではなく、改善保証なし。実機ブラウザおよび音声動作は未検証。


---

### 4.1.2 原資料：README_4.1.2.txt

出典ファイル：`StudyPortal_417_UTF8.zip`

Study Portal 4.1.2
重要数値・公式の暗記カードに閲覧日フィルターを追加。今日、1、3、5、7、14、30、60、90日前、任意の日付、推奨日（1/3/7/14/30/60/90）の合算。日本時間の既存日別閲覧ログ（Portalの解説リンク起動）を使用し、登録日・手動+1は含めない。複数日・複数回の重複は除外。資格/復習期日フィルター併用可。今日採点済み除外は任意。カード未登録問題を明示。既存の保存形式・同期設定は変更なし。バックアップ後、ZIPを展開して同じURL・同じファイル名で上書きしてください。
日数は独自の目安で、忘却曲線から一意に導かれるものではありません。


---

### 4.1.3 原資料：README_4.1.3.txt

出典ファイル：`StudyPortal_417_UTF8.zip`

Study Portal Ver.4.1.3 — 認知・記憶トレーニングの評価基準

変更：6課題の選択に連動し、研究参考値・出典URL・独自目標・難度別直近10回の全正解数・最高正解難度・安定習得を表示。音声/文字、自己採点/入力一致は別集計。順唱・逆唱・短文・業務指示には固定難度練習を追加（自動難度の連続正誤は変更しない）。自動調整の2連続正解/不正解と上限は従来のまま。遅延想起は新規記録の実経過日数を使う。旧記録は保持し、日数不明は間隔別集計から除外。
独自基準：直近10回のうち8回以上全正解で安定習得。複数日表示はその10回が2日以上にまたがるという意味であり、各日に10回合格したことを保証しない。成人標準・IQ・適性・診断とは異なる。
研究資料（2026-12-07確認）：Monaco et al. (2013), PMID 22689311, Table 3（イタリア成人362人、31〜40歳 順唱6.38 SD1.09、逆唱5.16 SD1.04）。Portalと検査条件が異なる。Meltzer et al. PMID 26374330（文の復唱の意味/音韻処理）。AHRQ Teach-Back Tool 5（理解確認）。Carpenter et al. (2022), doi:10.1038/s44159-022-00089-1（分散学習・想起）。これらはPortalの合格点を検証した研究ではない。
更新：通常のバックアップと認知・記憶画面の練習記録JSONを書き出し、同じ公開URL・同じファイル名で上書き。記憶訓練のローカル保存キー sp410.memory.local.v1 は維持。既存履歴は削除しない。資格・論文・自治体実務の処理、クラウド同期・IndexedDB保存プログラムは変更なし。ブックマークレットの再登録不要。
検証：Chromiumに実際の記憶トレーニング画面のHTMLとJSを読み込む隔離テスト（localStorageは模擬）。6課題の表示、旧記録の保持、難度/方式別集計、固定難度の入力一致と自動難度保持、375px横幅を確認。JS構文検査。HTTPとfile://の起動は環境制限でブロックされたため、Portal全体の実起動、実際のストレージ/同期、音声再生、Windows/iPad/iPhone実機は未確認。


---

### 4.1.4 原資料：README_4.1.4.txt

出典ファイル：`StudyPortal_417_UTF8.zip`

Study Portal Ver.4.1.4 — 資格解説の直接登録（試験導入版）

■更新
旧版でJSONバックアップと認知・記憶トレーニングの練習記録JSONを保存。既存GitHub Pagesの同じフォルダへZIPの内容を上書きし、Ver.4.1.4を確認する。既存HTMLの名前・公開URL・保存キーを変更しない。新規必須ファイル direct414.js / register414.html を含め、全ファイルを更新する。個人記録JSONは公開リポジトリにアップロードしない。既存のコピー用ブックマークは使用可能。直接登録用は初回のみ新規登録する。

■使い方（PC Chrome想定）
1. HTTPS版Portalを開き、共通教材登録の「Study Portalへ直接登録」をブックマークバーへドラッグ（Ctrl+Shift+Bでバー表示）。
2. Portalは同一ブラウザ・プロファイルで1タブだけ開いたままにし、保存・同期の準備完了を確認。
3. ChatGPT Webで資格解説が完成し、末尾に STUDY_PORTAL_META がある状態で、新規ブックマークを1回押す。
4. 結果用の小さなWebページが別タブに開く。対応する開いているPortalタブへ登録を依頼する。成功時は登録処理完了と既存登録関数の結果を表示。登録用タブを閉じ、学習を続ける。クラウド同期済みかはPortal本体の表示で別途確認。
5. 論文・自治体実務・コード取得失敗・複数コード・長大なコードは従来のコピー方式へフォールバック。送信元が確認できない場合は結果ページで明示的な登録操作が必要。ブラウザが新規タブを拒否した場合はChatGPT画面の案内から従来のコピーを使用。

■安全設計と制約
直接登録は資格学習に限定。最新版の回答だけを検索し、生成停止ボタンを検知した場合、事前照合停止、最新ユーザー発言に回答がない場合、複数の異なるコードがある場合は直接送信しない。ChatGPTの実際のDOM変更に対する完全な検知は保証しない。登録パケットは既存sp40Packet・sp40QualPlan・sp40Registerを使用する。正規のChatGPT会話URLとscopeを検証し、元の重複防止と直前登録取消を利用。分類競合時の確認も維持。直接登録は、保存準備前・未保存入力・処理中・同期競合・複数の応答Portalがある場合に停止する。旧版タブは直接登録の検出対象外なので、旧版は閉じてから使用する。
結果ページはURLフラグメントでパケットを受領し、直ちにhistory.replaceStateで除去する。URLフラグメントはHTTPリクエストには含まれないが、一時的にアドレス欄やブラウザ履歴等に現れる可能性がある。外部サービスへは送らない。ChatGPTのログイン情報を取得しない。登録コードに含まれるメタデータと会話URLのみを扱う。機密情報を含むコードは使用しない。
既存Portalタブと結果ページは同一オリジン・同一フォルダ内のBroadcastChannelで通信する。ファイル直接起動、別ブラウザ・別プロファイル、別オリジン、PWA/ブラウザ間のストレージ分離環境では保証しない。結果タブに応答がない場合は元のPortalの登録状況を確認し、むやみに再登録しない。直接登録結果ページの再読み込みではパケットを再送しない。

■検証
Node VM模擬通信13項目（実際のパケット解析関数、保存・登録関数と通信は模擬）通過。Chromiumの合成ChatGPT DOM 6項目（画面抽出・生成中・停止・複数コード・最新回答なし・コードなし、実際の遷移は模擬）通過。HTTP/HTTPSでの実ブラウザ起動は検証環境の管理者制限により遮断された。実際のブックマークバー操作、GitHub Pages、実IndexedDB・Supabase、Safari/iPad/iPhone、実ChatGPT画面は未検証。クラウド保存基盤は書き換えていない（直接登録の可否を返す読み取り専用関数だけを追加）。


---

### 4.1.5 原資料：README_4.1.5.txt

出典ファイル：`StudyPortal_417_UTF8.zip`

Study Portal Ver.4.1.5 — 直接登録のコード取得修正

更新前に通常バックアップと練習記録JSONを保存してください。従来のGitHub Pagesの同じフォルダに全ファイルを上書きし、旧Portalタブを閉じ、再読み込みして4.1.5を確認してください。
重要：ブックマークレット自体に取得プログラムが埋め込まれるため、旧「Study Portalへ直接登録」ブックマークは更新されません。共通教材登録欄の「Study Portalへ直接登録（4.1.5）」をブックマークバーへドラッグし直してください。従来のURL＋分類を一括コピーのブックマークはそのまま使用できます。

変更：最新回答を会話ターン単位で検出し、同一ターンの複数表示断片、標準外のコード要素、開いたShadow DOM、同一オリジンiframeも検索します。以前の回答やユーザーの入力は自動登録の対象にしません。複数候補は明示選択を必要とします。取得できない場合は理由を表示し、コード右上のコピーから貼り付け、「貼り付けたコードで直接登録」を押せば資格コードを直接登録ルートに渡します。閉じたShadow DOM、クロスオリジンiframe等は読み出せません。資格以外は従来のコピー方式です。登録・同期・データ形式・通信識別子は従来通りです。

検証：Chromium合成DOM 12項目、Node VM模擬通信13項目通過。実ChatGPT画面・GitHub Pages・Supabase・Windows/iPad実機未検証。画像から見える症状は自動取得失敗ですが、実際のDOMを取得していないため原因の断定はできません。


---

### 4.1.6 原資料：README_4.1.6.txt

出典ファイル：`StudyPortal_417_UTF8.zip`

技術資格 Study Portal Ver.4.1.6 — 直接登録の取得方法改善

4.1.5で「最新の回答の範囲を特定できません」と表示されるケースへの対策です。
1. 旧版で学習履歴のJSONをバックアップし、同期状態を確認してください。
2. 既存の公開フォルダにZIP内のファイルを上書きし、公開後にCtrl+F5でVer.4.1.6を確認してください。
3. 共通教材登録の「Study Portalへ直接登録（4.1.6）」をブックマークバーへ再登録してください。旧ブックマークの内部コードは自動更新されません。
4. Portalを同じブラウザで1タブ開き、ChatGPTの解説完了後に新しいブックマークを押してください。
   最新回答を識別でき、分類コードが1件の場合は従来通り直接登録を試みます。
   回答者の識別情報がない場合でも、可視コードから候補を抽出します。表示されたscope・問番号を確認し、「登録：…」を押してください。候補は自動送信されません。
   候補が出ない場合、コード全体を選択してブックマークを押すか、コード右上のコピーを押してパネルの「コピー済みコードを読み取る」を押してください。取得結果を確認して直接登録します。クリップボード権限が拒否された場合は貼り付けで代替できます。
5. 登録用タブの結果を確認してください。未保存入力や複数Portalタブ、同期競合の場合は従来通り停止します。

回答者を識別できないページでは質問文・過去回答との完全な区別ができません。候補の内容を確認してから登録してください。非公開のShadow DOM・別オリジンiframeなどからは取得できない場合があります。ChatGPTの実画面・本番同期・Windows実機は未検証です。
既存の登録、記憶トレーニング、保存スキーマは変更していません。SQL再実行不要。旧版のコピー方式も残しています。
検証：Chromium合成DOM 20/20、模擬通信・登録13/13（実際のパケット解析関数、模擬保存）。


---

### 4.1.7 原資料：README_4.1.7.txt

出典ファイル：`StudyPortal_417_UTF8.zip`

技術資格 Study Portal Ver.4.1.7 — テキスト学習

【更新】
旧4.1.6を基に追加。バックアップJSONを取得し、他端末・タブを閉じてから同じフォルダ・同じGitHub Pagesリポジトリに全ファイルを上書きしてください。従来の日本語HTML名、IndexedDB名、同期の設定は変更していません。新規 text417.js が必須。SQL追加はありません。
新しい「Study Portalへ直接登録（4.1.7）」をブックマークバーに登録し、4.1.6のブックマークと区別してください。テキスト用の共通コピー方式も新版のブックマークレットへ更新してください。旧版のブックマークレットは既存モードでのみ使用できます。
タブなし登録を使うPCは、別添のChrome拡張1.1.0を旧拡張と同じ解凍先に上書きし、chrome://extensions/ の再読み込みボタンを押してください。古い拡張を残したまま新規に追加しないでください。ChatGPTとPortalを再読み込みしてください。iPhone/iPadは従来の共通登録方式を使用できますが実機未検証です。

【使い方】
1. 上部の「テキスト学習」を選択。テキスト名、項目・章節、印刷ページ番号を入力。版・年度、分野は任意。同名異版は版を分けて登録してください。
2. 「教材を準備して解説プロンプトをコピー」。準備済み・解説未登録のカードができます。同一の書籍・版・項目・ページ範囲は重複作成しません。
3. ChatGPTの新規会話へ指定ページすべてのスクリーンショット（またはPDF）を添付し、プロンプトを貼り付けます。画像にページ番号が見えない場合は、画像と印刷ページ番号の対応を明示してください。
4. 照合ゲートを通過し解説が完成したら、末尾に出る STUDY_PORTAL_TEXT_META を従来と同様に登録。直接登録ブックマークレット、または共通登録欄に会話URL＋コードを貼り付けて登録できます。最新回答の識別ができない場合は候補を選びます。タブなし拡張更新済みの場合は新しいタブを開かない方式を引き続き使えます。
5. テキスト学習の書籍フィルタ、項目・ページ検索から解説を開く。登録済みと本人の学習完了は別。学習完了は手動で記録。同一項目に別解説URLも追加可能。閲覧回数はPortalから開いた操作の回数です。

【ページ】P194-P202 は両端を含む9ページ。194,196-198 のような非連続ページも可。全角数字や重複入力も正規化。1～100000の正整数、1教材最大1000ページ。教材は1回につき1章節・1ページ集合。別項目は別に準備。書籍・版ごとに重複ページを除いた解説済みページ数を集計します。全書籍の総ページ数が不明なので、書籍全体の習得率は推定しません。

【保存範囲】Portalには書籍・版・項目・ページ・会話URL・閲覧・完了状態のみ保存。画像や回答全文を自動収集しません。元会話が削除されると解説リンクは利用できなくなります。テキストの学習記録は既存のJSONバックアップ・アカウント同期に追加する設計。過去問の問題別統計には混ぜません。横断検索には含まれます。テキスト専用の日別グラフは今回未実装。本人による画像照合・AIの解説精度は別途確認が必要。登録コードのverifiedはAIの照合結果を表す自己申告であり、独立した検証ではありません。

【テスト】TEST_4.1.7.txtを参照。ブラウザの通常URLとfile URLへの遷移は検証環境のポリシーで遮断。Chromiumの模擬ページで保存をスタブ化した検証を実施。実際のIndexedDB、Supabase、GitHub Pages、Chrome拡張、本番ChatGPT、iPhone・iPadは未検証。バックアップを保持してください。


---

### 4.1.8 原資料：README_4.1.8.txt

出典ファイル：`StudyPortal_419_UTF8_FIXED.zip`

技術資格 Study Portal Ver.4.1.8 — テキスト画像読取・日記

【更新】
4.1.7からの完全更新版。旧版でJSONバックアップを取得し、他端末・タブを閉じて同じフォルダ／GitHub Pagesの同じ公開先に全ファイルを上書きする。日本語HTML名は従来の「技術資格 Study Portal Ver.2.6.html」。IndexedDB名・アカウント・SQLは変更しない。新規 diary418.js は必須。Ctrl+F5等で4.1.8表示を確認。共通コピー・直接登録の両ブックマークレットを再登録する。Chromeタブなし拡張は別添1.2.0を既存フォルダに上書きして再読み込みする。

【テキスト】
書籍名のみ必須。版・分野・章節は任意。ページの事前入力は不要。教材準備ボタンで依頼IDを保存し、ChatGPTに全スクリーンショットを添付してプロンプトを送信。AIは実際に読めた章節と印刷ページ番号だけを登録コードに出す。Portalが画像そのものを解析するのではない。番号や見出しが不明なら空欄、本文判読不能や重大不一致なら登録コードなし。連続性を推測してページを補わない。未確認ページは集計外。解説リンクを登録後に教材カードの「章節・ページを編集」で開始／終了の数字入力、複数範囲を追加できる。編集してもリンク・閲覧・完了記録は保持する。同じ書籍・版・章節・ページの既存カードとの重複編集は拒否する。旧4.1.7の登録済みカードとv1コードも維持。v2の依頼を再コピーする場合は解説待ちの依頼欄から操作。AIの読取・照合結果は本人も確認する。

【日記】
1. 上部「日記」で対象日（日本時間）、必要なら自由メモを入力。メモはChatGPTに直接書いてもよい。任意でPortal当日の登録・閲覧等をプロンプトに含める。
2. 日記プロンプトをコピーしてChatGPTに送信。当日の出来事、良かったこと・困ったこと、質問一覧、1行/5行/10行/詳しいまとめ、12項目のAI推定と根拠を生成する。別チャットの検索可否はChatGPTのアクセス範囲に依存し、全会話の完全自動取得はできない。不足する質問は本人が追記する。
3. 回答末尾の STUDY_PORTAL_DIARY_META を「URL＋分類を一括コピー」から共通教材登録で保存する。直接登録ブックマークも日記ではコピーに切り替わる。日記の内容がURLフラグメントに載らないよう直接タブなし通信の対象外とした。
4. 日記帳の長さ切替、月・検索、質問・学習項目の一覧、AI推定の根拠、自己評価の編集を使用。日記は1日1件、再登録は確認のうえ旧版を保持し自己評価を引き継ぐ。削除は一覧からの非表示（同期・バックアップに残る場合あり）。
5. グラフは7/30/90/365日、12項目を選択、自己評価（実線）・AI推定（破線）を分けて表示。0～10の独自の振り返り尺度で医学的基準ではない。情報不足の値はnullで、グラフは欠測を補間しない。疲労・ストレスは大きいほど強い。総合点は作らない。

【プライバシーと制約】
日記本文・質問・評価・元会話URLは既存アカウントの保存・JSONバックアップ・設定済みのSupabase同期対象。個人情報や職務上の機密情報を含めない。バックアップを公開リポジトリにアップロードしない。日記だけの端末限定保存機能は未実装。質問一覧には実際に確認できたものだけを含め、質問と実行・学習完了は区別する。

【テスト】TEST_4.1.8.txt 参照。模擬ブラウザとNodeで確認。本番ChatGPT、実際の画像認識、Chrome拡張インストール、Windows・iPad・iPhone、実際のIndexedDBとSupabase同期は未検証。


---

### 4.1.9 原資料：README_4.1.9.txt

出典ファイル：`StudyPortal_419_UTF8_FIXED.zip`

技術資格 Study Portal Ver.4.1.9 — 配置統一・日記音声入力・コピー＋ChatGPT

4.1.8からの更新版。主な変更：日記画面の配置を上部の共通登録と揃え、日記は音声入力前提として記述欄を削除、生成プロンプトに「日記記述欄として入力してください」の案内を追加。資格学習のコピー／コピー＋ChatGPTの配色を反転。テキスト・日記・論文・実務・認知記憶に「コピー＋ChatGPTを開く」を追加。


### 履歴の補足

Ver.4.0.5の専用READMEは確認できず、アーカイブには4.0.4のREADMEが入っていた。その他、独立した原資料のない版は詳細を断定しない。
