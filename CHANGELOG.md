## NEXUS Ver.6.0（2026-12-08）
- 収集基盤・画面処理の責務分離、共通ビルド、コード整形・命名規則、自動品質検査を統合するリリース。
- 既存URL、学習記録の保存キー、観測ID、DB構造、収集設定、百科事典の個別データ規格は維持。
- PWAキャッシュ名と配信用アセットのバージョンを6.0に更新。実端末・本番DBの検証は配信後に実施。
- 復元用ブランチ：`backup/pre-nexus-refactor-20261208-241ef6f`。

## 大阪府大気観測 全18項目 p1（2026-12-08）
- 大阪府測定実施状況の公式○を毎回HTMLから読み取り、項目別日報の局・種別・日付・選択項目・単位・24時間ヘッダーを照合。集計表と○数不一致時は停止する。
- 18項目、既存対応指標と新規AIR.30（メタン実測）、AIR.31（全炭化水素）、AIR.32（交通量）を独立実測系列として保存。SO₂既存主カード・予報・履歴は維持。CH₄モデル濃度やO₃/PM10は実測に置き換えない。
- 実測優先・地域/局選択・最新値、途中平均/積算/最多方位、同一時間比較、最大4系列、取得経路/時刻/原典。候補は実測データ取得後の公式○局。欠測の数字化・モデル代用は禁止。
- probeはDB書込なし。collectはWORLD_OSAKA_AIR_ALL_ENABLED=trueで許可後。既存SQL使用。原本HTMLとハッシュをActions成果物に30日保存。
- 実装はp4保存版に対する差分。外部通信、本番DB、最新並行改修との統合は未検証。公式日報のHTML仕様変更・局名称相違時は停止しprobeログを確認する。


## AIR.07 p4 — 大阪府全域（2026-12-08）
- 2026年4月1日の大阪府測定実施状況のSO₂全34局（一般27、自排7）を登録。16市に実測局、27市町村はSO₂実測局なし。公式局番号・住所を設置履歴と照合。豊中603は府台帳の局名不整合を市公式資料の所在地・種別と照合し、日報名「豊中市役所」だけを許容。
- 43市町村の概略代表座標＋既存塚本の44予報地点。既存系列ID・座標を維持。座標は市町村コード一覧の概略値（0.01度丸め）、測定器位置ではない。
- 地域・実測/予報選択、局なし表示、最大4系列比較、取得経路、同一格子警告を維持。実測局なしで他地域や予報に自動代用しない。
- 既存252実測・塚本予報は既存取得担当のまま。probeは全34局・44地点を検査、collectは重複担当を除く。欠測局は警告・保存なし。新規全域取得は WORLD_AIR07_ALL_OSAKA_ENABLED=true で明示有効化（p3の変数は残してよい）。既存データ削除なし、追加SQLなし。
- 公式出典：https://taiki.kankyo.pref.osaka.jp/status/ 、https://taiki.kankyo.pref.osaka.jp/download/secchi/ 、https://www.city.toyonaka.osaka.jp/machi/kankyoseisaku/hozen_kougai/taiki/taikikankyojoho.html 、https://www.pref.osaka.lg.jp/o040060/shinko/shichoson_gaiyou/index.html 、https://hspnext.sakura.ne.jp/leaflet/todoufuken/html/prefcode.html
- 本番通信・Supabase保存・配信は未検証。probe原本・利用条件・欠測状況を確認して有効化。


## AIR.07 p3 — 地域・表示系列の選択（先行実装）
- 実測主表示と従来の予報前日比を維持。観測解説詳細のみ、地域→系統→地点の選択、保存有無、取得スナップショット、原本・時刻・定義・経路、最大4系列の共通時間比較を追加。
- 大阪府公式日報・測定実施状況（2026年4月）・局台帳に基づく11局（うち252は従来取得を再利用）。豊中市役所は台帳の局名表記不整合があるため今回除外。公式資料 https://taiki.kankyo.pref.osaka.jp/status/ / https://taiki.kankyo.pref.osaka.jp/download/secchi/ / https://taiki.kankyo.pref.osaka.jp/report/dayreport_item/?day=&itemSelect=0
- 予報は塚本既存＋大阪市中心部・豊中・吹田・堺の4代表座標。新規は独立source_id `om_air07_region`。応答格子を記録し、同じ格子の場合は警告。初期時刻・発表時刻は原典と対応が確認できない限り不明。
- `AIR.07 SO2 regional series` の `probe`（days=2）を先に実行。全局・予報の取得結果、利用条件を確認後、既存Actions Variablesに `WORLD_AIR07_REGIONS_ENABLED=true` を追加し `collect`。既存252・om_air設定は変更しない。追加観測は毎時、追加予報は原則6時間ごと（手動は毎回）。原本はActions artifacts 30日、DBには時別値・SHA・取得時刻。追加SQL不要。既存の実績は削除しない。
- 本番未反映。実通信・保存・端末確認は未完了。合成データ試験は実データ検証の代替ではない。全件日次値比較は既存カードで継続、地域比較では共通時刻のみ使用。未来対象日は世界観測の日付選択で変更。
- ローカル検証：旧p2 390px回帰試験PASS、詳細画面の実showHeader＋p3ヘッダーの390pxブラウザー試験PASS（地域切替、未取得、最大4系列、同一時間、同一格子警告、取得履歴・経路）、Python単体試験6件PASS、JS構文検査PASS。外部HTTP試行はDNSエラー。実通信はActionsで要確認。



## 2026-12-08 — AIR.07 pilot 2: 実測数値と予報前日比の復旧

- 全項目監査一覧（スクリーンショットの画面）にもAIR.07専用パネルを適用。ダッシュボード・カタログの専用パネルと統一。
- 保存済みのOBS時別配列から最新の有効な1時間値（μg/m³参考換算、原値ppb、終了時刻）と途中平均（有効時間数）を表示。24時間未完備のDB日平均は変更しない。欠測・負値は平均から除外、0は有効。
- 実測の前日/7日前/30日前は現在の有効な時間位置すべてに過去日の同一局・同一系列・同一換算条件の有効値がある場合だけ、同一時間平均を比較。最新1時間の原値比較も表示。欠測時は比較不可。基準0では相対率を出さない。
- FCST同士の前日/7日前/30日前の差と増減率を復活。予報の変動であり実測濃度の変化ではないと明記。既存の赤/青強調と系列・完全性チェックを使用。予報スナップショットを切り替えると比較も更新。予報初期時刻が不明な場合は従来どおり不明と表示。
- 既存の4詳細タブ（実測・予報・比較・取得経路）を保持。AIR.07以外の比較処理を変更しない。DB・収集スクリプト・Actions Variables・SQLは変更不要。
- 導入: p1導入済みなら `world500.js` と `sw.js` を差し替え、CHANGELOG.mdの差分を統合。並行修正がある場合は安全差分キットを使い、リポジトリのルートに対して `python apply_air07_fix.py <repo>`（Python 3.9+、Node.js必須）を実行する。アンカー不一致時は上書きしない。コミット・push後、GitHub Pagesの配信完了を確認して再読込する。過去の取得データを利用できるため、通常はcollectの再実行不要。
- 検証: 保存済みp1を基準に構文チェックと模擬レコードによるブラウザテストを実施。本番DB/端末および他の並行更新との統合は未検証。


# AIR.07 先行実装 pilot1 — 実測・予報の分離と取得経路

対象：AIR.07（二酸化硫黄）のみ。既存データ・他の項目・日記・認証を変更しない。実測の候補局は出来島小学校（大阪市、西淀川区、公式局番号252、自排局）。一般環境・住宅街の代表ではない。予報は既存 om_air を使用する。

## 導入・検証手順
1. 現行リポジトリをバックアップしテストブランチで `python3 apply_air07.py /path/to/study-portal` を実行。アンカー不一致時は中止し手動統合する。共有ファイルの丸ごと上書きはしない。`git diff` で AIR.07 以外の変更がないことを確認。既存の世界観測用 Supabase RPC を利用し、追加 SQL は不要。
2. `WORLD_SUPABASE_URL` (Actions Variable)、`WORLD_SUPABASE_SECRET` (Actions Secret、サーバー用のみ) は既存設定を再利用。`WORLD_AIR07_OBS_ENABLED` は初回未設定または false。既存の `om_air` 有効化設定は変更しない。
3. Actions → AIR.07 SO2 station observations → Run workflow → `probe`, days=2。これは読み取りのみ。artifact `air07-source-evidence` の HTML・取得日時・SHA256・局名・日付・単位・時別列を確認。公開ページの機械取得・利用条件を確認してから有効化する。HTML構造に不一致があれば失敗扱い。データを捏造・代替しない。
4. テストDBで `WORLD_AIR07_OBS_ENABLED=true` を設定し、同 workflow の `collect` を実行。既存 om_air の `probe` → `collect` は Daily World Log pilot の sources=om_air（既存承認済みなら再取得のみ）。実測のみ毎時25分UTCに収集試行（Actions遅延あり）。
5. 世界観測 → AIR.07 → 実測の主表示 → 詳細 → 実測/予報/比較・乖離/取得経路・定義を確認。日付を変えて保存予報を閲覧。予報スナップショットは取得時刻別選択。モデル初期時刻・発表時刻が取得できない場合は不明。取得時刻基準の対象時間差とは区別する。観測値未取得なら「—」表示。
6. 比較は同日、同単位、予報取得が観測区間開始以前、予報両端・観測値が揃う場合のみ。両端瞬時値の平均と1時間実測値の参考乖離。24時区間は翌日境界のため対象外。相対差は実測0なら算出不可。局とモデル格子の代表性差、25℃・1気圧の参考換算に注意。原本HTMLは Actions artifact に30日保管、予報は既存の時別値・ハッシュ・URL（完全JSONは未保存）。
7. 実測・予報の本番通信、DB保存、iPhone/iPad実機、連続稼働は未検証。probe合格前に本番有効化しない。実測取得停止時も予報を実測に代用しない。

## 検証記録
- Pythonの3テスト（正常値・日付/局名/単位/列不一致・未来観測拒否・欠測・ゼロ/負値）、JS構文、Chromiumの幅390pxでのAIR.07単体UI（4タブ、取得日からの暦日差、23時間区間の乖離、実測未取得時の表示）：合格。合成データのみ。
- 全画面統合の模擬ブラウザ試験は時間内に完了せず、合格扱いにしない。外部ネットワークへの直接接続と本番DB書込は実行できていない。現行mainとの完全一致は未照合。


# Ver.5.2.8 — 世界観測百科事典の個別ファイル制作基盤

## 導入手順
- 基準は添付 `study-portal-main (1).zip`（Ver.5.2.7、GitHub ZIPコメントのコミット `3febbd3f1ddc66e522839da1e73ac5796b43b8de`、SHA-256 `4503f40b73c16378506eb64bed6d70f87bb3e4983cd77f3056df62d66c7ed219`）。ZIPの全ファイルをリポジトリルート相対パスのまま一括アップロード・上書きし、同一コミットにする。古いファイルは削除しない。並行して変更したJS/HTML/SW/CHANGELOGがあれば差分統合する。
- GitHub Pages配信完了後、PCではCtrl+F5。世界観測からWX.01の解説を開き、Wikipedia導入、4タブ、数式、図、数値評価を確認する。百科事典一覧の整備情報は自動探索で更新される。
- 今後は制作規格に従う対象ID別ZIPを、同じ階層に追加または対象IDだけ上書きする。items/<ID>.jsonとstatus/<ID>.jsonがペア。異なるIDの制作は共通ファイルを書き換えずに併存。同一IDの並行改訂は競合するため直列化。契約は `world_backend/encyclopedia_contract/README.md`、他チャット用の入力セットZIPは別途添付（GitHubへの一括アップロード用ではない）。
- SQL、probe、collect、Actions変数、APIキー、GitHub Pages設定、Supabase設定の変更は不要。

## 変更内容
- 700項目を維持。既存のmanifest/分類別JSON/旧個別JSON/同梱短文を温存し、正式IDから新規個別本文を遅延読込。Wikipedia導入を4タブの前に独立配置。未作成時は未整備の表示のみ。既存MathJaxと図・数値評価・学習状態を利用する。
- 個別本文の規格・名称/単位/ID・改訂番号を確認。旧版より新しい本文を優先し、破損・同一改訂競合・巻き戻りは前回確認済み版または旧版を優先。新規個別JSONは検証後のみ専用キャッシュに保存。SWのキャッシュ版更新時は従来の百科事典資産を移行する。
- 一覧は個別statusへのHEAD（存在時GET、HEAD不対応時GET試行）を最大12並列で読み、旧整備台帳と集約。本文の全件取得なし。通常の世界観測・日記・統計表示では一覧探索を行わない。700件のHEADが必要になるため初回の一覧集計には時間がかかり得る。途中経過、通信不能、5分のセッション内再照会抑止と前回確認済み情報の保存を実装。共有索引ファイル・追加ワークフロー・外部API不要。
- 見本はWX.01 rev3。既存図版9枚を再利用し、Wikipedia導入、比較条件、確認問題、出典1件を追加。他の9既存解説と未作成項目、アイコン、700項目マスタ、取得コード、ワークフロー、認証、日記・統計データは変更しない。

## 検証結果
- JS構文、JSON Schema、実マスタ照合、参照・図ファイル・ZIPのCRC/パス検査：合格。
- 既存ナビゲーション模擬試験：8モード、700項目、626統計選択肢、日付共有、日記の不要な観測照会なし、モバイル、ページ例外なし：合格。
- 既存百科事典回帰試験（新規test_encyclopedia528.py）：700ID、旧10解説、Wiki導入順、4タブ、MathJax、図、操作教材、模擬観測値・30日比較、欠測、系列区別、モバイル、学習保存、404フォールバック、サブパス：合格。元テストのアイコン欠損試験を明示404模擬にし、遅延画像はスクロールして確認。実際のアイコンは不変。
- 追加の個別制作契約試験：独立2ID、一覧のメタのみ取得、改訂分離、古い版・同一改訂の異なる本文・破損の拒否、模擬Cache Storageを使った新規ローダー・オフライン復旧：合格。高速で閉じて再度開くときのcloseイベント競合を修正。模擬記事はテストコード内のみで公開コンテンツに含めない。
- 旧MathJax試験：21式+4追加構文、旧20出典の構造、9SVG：合格。
- 未検証：本番GitHub Pagesへの公開・HEAD応答/キャッシュ遅延、実SWのインストール/更新、実Cache Storage/実機オフライン、Supabase実認証/同期、旧出典全件の独立再監査。実HTTPナビゲーションは環境制限で遮断されたため模擬通信/Cache Storageを使用。個人データは読み取っていない。全機能の本番保証はしない。

## 更新ファイル一覧
- `world-encyclopedia.js`
- `world500.js`
- `sw.js`
- `技術資格 Study Portal Ver.2.6.html`
- `CHANGELOG.md`
- `world_backend/test_encyclopedia528.py`
- `world_backend/test_encyclopedia_contract528.py`
- `world_backend/encyclopedia_contract/02_PRODUCTION_REQUEST.txt`
- `world_backend/encyclopedia_contract/README.md`
- `world_backend/encyclopedia_contract/baseline.json`
- `world_backend/encyclopedia_contract/item.schema.json`
- `world_backend/encyclopedia_contract/status.schema.json`
- `world_backend/encyclopedia_contract/validate.py`
- `assets/world-encyclopedia/notes/WX.01/CHANGELOG.md`
- `assets/world-encyclopedia/notes/WX.01/INSTALL.md`
- `assets/world-encyclopedia/notes/WX.01/VALIDATION.md`
- `assets/world-encyclopedia/items/WX.01.json`
- `assets/world-encyclopedia/status/WX.01.json`

---

# Ver.5.2.7 — 日記・世界観測・観測統計の独立ナビゲーション

## 導入手順（5.2.6適用済みを前提）
1. ZIPを解凍し、リポジトリのルートに `技術資格 Study Portal Ver.2.6.html`、`portal4.js`、`portal4.css`、`diary418.js`、`world500.js`、`sw.js`、`CHANGELOG.md` を同一コミットで上書きする。HTMLとJSを一部だけ更新しない。並行編集済みのファイルは差分統合する。
2. `world_backend/test_navigation527.py` を追加し、`world_backend/test_encyclopedia526.py` を上書き（任意のローカル試験用）。旧版のブラウザ試験の一部は旧DOMのIDを前提にするため、そのままでは現行画面に適合しない。
3. GitHub Pagesの配信完了後、Ctrl+F5で再読み込み。上部メニューから「日記」「世界観測」「観測統計」を直接切り替え、日付の共有と旧機能を確認する。
4. SQL・Actions変数・probe・collect・認証設定・観測データの移行や削除は不要。既存のアイコン、百科事典JSON、MathJax、観測項目マスタ、取得コードには手を加えない。

## 変更内容
- 日記、世界観測、観測統計を独立したmain直下の兄弟セクションに分離。上部メニューに「世界観測」「観測統計」を追加。8モードの選択状態を排他的に管理する。
- 日付操作は単一のDOMと既存IDを維持し、選択した画面へ移動。日記と観測で同じ選択日を保持する。画面モードの既存sessionStorage保存方式にも対応。
- 日記内の観測カード全件・過去比較・観測候補台帳の重複描画を廃止。選択日の世界観測へ移動するリンクを残す。統合JSONのコピー・出力・復元は任意の折りたたみ欄へ移動。統合出力ボタンを押した場合のみ必要な観測値を照会し、取得不能時には出力を停止する（利用可能な端末キャッシュは既存仕様どおり明示）。日記への移動だけで観測DBを照会しない。
- 世界観測側に全700項目の点検、比較、アイコン、百科事典、原典、取得状況、月次年次統計を維持。観測統計側の既存グラフや系列条件は変更しない。
- 変更したHTMLのJS/CSS参照クエリとService Workerキャッシュ版を更新。スマホで上部ボタンを折り返す。
- 最低気温の全面改稿は今回の範囲外（前回の作業は中断）。最高気温の5.2.6版を維持。

## 検証結果
- HTML全IDの一意性、独立セクション構造、JS構文確認：合格。
- test_navigation527.py：Chromium模擬ブラウザで実HTMLと主要アプリスクリプトを使用。8モードの選択、3画面の日付共有、日記から観測への移動、統合JSON折りたたみ、日記を開いた際の観測照会ゼロ、模擬観測18.5℃の表示、700項目の点検と626項目の統計選択肢、モード保存設定、390px幅のメニュー折返し：合格。実行時例外なし（about:blankの制約により未変更の直接登録スクリプトdirect414.jsは試験対象外、端末保存は模擬）。
- test_encyclopedia526.py：新DOMに合わせて試験を更新。アイコン、欠測、30日比較、700件の整備台帳、10件の解説、4タブ、MathJax、図解、操作教材、時別データ、404復旧、模擬学習保存：合格。
- test_math526.py：21数式＋4追加構文、20出典、9SVG：合格。
- 5.2.6の百科事典・図解・アイコン・観測項目マスタはバイト単位で変更なし。ZIP整合性確認。
- 本番GitHubの最新HEADや並行編集は未取得。ローカルの5.2.6配布基準（共通portal4.js・diary418.jsは5.2.1の基盤）を使用。本番Supabase・認証同期・実端末・実際の統合JSONコピー/復元・SWの配信切替は未検証。HTTPローカルナビゲーションはブラウザ環境の制限で失敗したため、実HTMLとスクリプトを直接読み込み通信・保存を模擬した試験へ変更した。

---

# Ver.5.2.6 — 世界観測百科事典・WX.01 最高気温 全面改稿（品質基準 第1稿）

## 導入手順（5.2.5適用済みを前提）
1. ZIPを解凍し、リポジトリのルートと同じ相対階層に配置する。ルートの `world500.js`、`world-encyclopedia.js`、`sw.js`、`CHANGELOG.md`、整備・出典管理CSVを上書きする。
2. `assets/world-encyclopedia/manifest.json` を上書きし、`WX.01.json`、`figures/WX.01/` 内9 SVG、`vendor/mathjax/` 内3ファイルを追加する。既存のWX.json、他分類、他の図、assets/world-icons/内の画像は削除・上書きしない。旧WX.01短文は通信失敗時のみ明示的に表示する互換用としてWX.json内に残す。フォルダの階層・大文字小文字を維持する。
3. `world_backend/test_encyclopedia526.py`、`world_backend/test_math526.py` は任意のローカル試験用。GitHub Actions追加なし。SQL・HTML・認証設定・既存のデータ取得処理・probe・collect・Actions変数変更はすべて不要。並行編集したJS/SWがあれば差分統合する。
4. GitHub Pagesのデプロイが完了したら https://satoshisuzuki3104.github.io/study-portal/index.html を再読込（PCはCtrl+F5）。WX.01の観測解説を開き、4タブ、数式、図、操作教材、実値の比較を確認する。新しい長文が出ない場合は `/study-portal/assets/world-encyclopedia/WX.01.json` と `/study-portal/assets/world-encyclopedia/vendor/mathjax/tex-svg-full.js` の配置を確認する。旧版表示の注記を見落とさない。保存データ・個人の学習状態を消去しない。

## 編集・実装
- 全700観測IDと既存9解説をそのまま維持し、最高気温（WX.01）だけを独立した個別遅延読込ファイルに全面改稿。本文、数式の説明、確認問題の解答を合計7,795字（基本1,294、原理3,784、評価812、実務1,905。見出し、式のソース、図注、書誌は除く）。4タブ・15章、独立数式21ブロック、インライン数式、9枚の自作SVG、操作教材2件、理解度チェック3件、20出典。公式サイト・大学教材・技術資料を参照し、原典リンクと参照箇所を章単位でも提示。気象庁の2026年4月17日「酷暑日」名称決定を反映。
- LaTeXは構造化JSON内に保持。MathJax 3.2.1の配布版 tex-svg-full.js をローカルに同梱（Apache-2.0、LICENSE・NOTICE同梱）。base/amsに限定、文字列をHTMLとして挿入しない、危険なTeX命令を拒否、描画失敗時は注記と折りたたみ原文を表示。SVG描画のためフォントファイルの配布やCDN不要。MathJaxは数式のあるタブを開いたときだけロード。長い式は横スクロール。補助MathMLが重複表示される問題を修正。テーマの既存色・端末幅を尊重。タブ内目次、見出し、入門・標準・専門の章ラベル、章ごとの図と出典、理解度確認、タブ切替時のスクロール復元を追加。深度フィルタと端末間読了位置同期は未実装。
- 数値評価は既存の同一系列判定、期間照会、標本数条件を継承し、気温用語と実保存値の範囲・平均・現在値の図を追加。平年値の登録は未実施。予報リードタイムが揃わないことや、保存値の分布と科学的な異常判定の違いを説明。摂氏温度の変化率を算出しない。全仮想データ・模式図・シミュレーションは実観測ではないと明記。公式画像や写真の転載はなし。熱収支・時定数シミュレーションは教材のモデルであって予報・設備設計用計算ではない。
- 700項目の整備状況：作成済み4（従来3＋WX.01）、作成中6、未作成690、独立検証済み0。新規ファイル未取得・版不一致時は旧短文へのフォールバックを明示。既存の他項目の描画・取得・学習保存・アイコンを維持。SWキャッシュ版5.2.6。数式資産や個別記事は既存の百科事典用キャッシュ経路を使用するが、実PWAのオフライン検証は未実施。

## 品質評価（編集者による暫定自己評価・独立評価ではない）
| 評価 | 配点 | 自己評価 | 根拠と残課題 |
|---|---:|---:|---|
| 正確性 | 20 | 18 | 原典照合・計算再検算。外部専門家査読未実施 |
| 定義・原理・機構 | 15 | 14 | 分子運動、熱収支、境界層、移流、観測のつながり。さらに発展理論の余地 |
| 数式・導出・計算例 | 10 | 9 | 21式、解析解、複数計算例、全式の描画確認。独立検算未実施 |
| 図・グラフ | 15 | 12 | SVG9点・実履歴グラフ・操作教材。観測機器実物写真、図の専門家レビューなし |
| 初学者への親切さ | 10 | 9 | 生活例、誤解の訂正、確認問題、深度ラベル。読者テスト未実施 |
| 数値評価 | 10 | 8 | 同系列・欠測・分布・用語区分。公式同一地点平年値・実履歴検証未実施 |
| 実務・資格 | 10 | 9 | 電気・空調・自治体施設、近似の限界。実在過去問未照合 |
| 出典 | 5 | 5 | 20資料、章別リンク、確認日・参照内容を登録。長期リンク維持は別課題 |
| 読み物 | 5 | 4 | 導入から理論・実務へ展開、目次。読者による評価未実施 |
| 合計 | 100 | 88 | 90点は今後の検証・改善目標。自称「完成品質」「独立検証済み」とはしない。 |

## 検証結果（ローカル・模擬通信）
- 700 ID、旧マニフェスト699件、従来の分類JSON5件（既存9本文と旧互換WX.01）、カタログ、WX.01アイコンのバイト同一性確認。
- Node構文試験（3JS）合格。`test_math526.py`：21記事数式＋積分・行列・対数・連立の4追加ケース、20出典ID、9 SVG文書を確認。`test_encyclopedia526.py`：PC/390pxスマホ幅、アイコン、TEC・旧3記事、全700項目一覧、WX.01新記事、4タブ、数式（インライン含む）、補助MathML非重複、操作教材の値変更、30日比較、同系列・欠測・不完全集計除外、学習保存モック、遅延ロード、全階層404時の旧解説フォールバックの回帰試験合格。
- 実データと本番GitHub Pagesの配置、実iPhone/iPad、ダークモード実機、PWAオフライン、クラウド同期、全出典の独立査読、関連過去問は未検証。ライブラリの更新・セキュリティ保守は今後の継続課題。ブラウザ試験の数値は模擬データである。

---

# Ver.5.2.5 — 百科事典・地上気象第1回（平均・時別・日較差）

- 少数ずつ高品質で整備する方針。WX.03 平均気温、WX.04 気温（時別）、WX.07 日較差の3項目に4タブ分の本文、式・記号・単位、測定・モデルの区別、数値評価の条件、実務・資格・関連項目、公式資料5件ずつ、自作SVG模式図を登録。既存7件は原文維持（作成中）。全700 ID：作成済み3、作成中7、未作成690。独立した専門レビュー・個別過去問照合・実運用は未完了。公式正常範囲・平年値を捏造せず未登録。
- 気象庁の正時1〜24時平均とPortalの0〜23時モデル標本平均を区別。WX.04の保存スキーマを調査し、既存のpayload.extra.hourly_valuesの24時刻を詳細「数値の評価」で折れ線と表に表示。代表値は日平均であることを注記。nullを0にしない、欠測を挟む線分は描かない、同時刻の過去比較は未実装。時別値のZスコアは行わない。標本の時刻・単位・変数が照合できない場合は表示しない。既存のcoverage.valid_hours/expectedを不完全集計判定にも追加（比較に使用しない）。取得コード・観測データ自体は変更しない。
- 配布：world-encyclopedia.js、world500.js、sw.js、CHANGELOG.md、2管理CSVをルートへ。assets/world-encyclopedia/WX.json、manifest.json、figures/WX.03/temperature.svg、figures/WX.04/temperature.svg、figures/WX.07/temperature.svgをその階層に配置。world_backend/test_encyclopedia525.pyは任意のローカル試験。既存の他分類JSON・SVG・アイコンを削除しない。スキーマ版5.2.4を維持し、キャッシュ版5.2.5へ更新。公開JSON・新規図の同梱フォールバックも更新。SQL、Actions、probe、collect、メインHTML変更不要。並行編集したJS/SWはマージ。
- 検証：既存7本文の完全一致、全700 ID、既存カタログ・WX.01アイコンの同一性、マニフェストと同梱データ一致、JS構文、模擬ブラウザで新規3本文と4タブ・SVG、時別23/24標本の0と欠測の区別、線の分断、部分集計の除外、既存アイコン・30日比較・個人学習保存モック・404時の旧解説復旧を確認。実サイト、実Supabase・実端末・クラウド同期は未検証。公式資料の参照先確認と内容作成は実施したが、全項目の独立検証済みを意味しない。

---

# Ver.5.2.4 — 百科事典HTTP 404復旧・観測カード右上アイコン

- ユーザーの指定位置（カードの名称・観測解説ボタン・IDの右側、数値より上）に共通アイコン枠を追加。日次カード、期間統計、過去参考値、全項目点検、カタログ・日記の全項目詳細に対応。ヘッダーの幅に応じ40～80px程度に縮小し、縦横比1:1、object-fit:containで表示。画像未登録・取得失敗時は空枠（破損マークなし）。欠落画像の再取得を同一ページ内で抑制。画像遅延読込。
- `assets/world-icons/WX.01.png` のように観測IDと完全一致する大文字・半角ドット・小文字拡張子 `.png` を使用。追加画像にマニフェスト更新・SQL・JS編集・Actions不要。推奨透過PNG 256×256px、512×512pxも可。ユーザー提供120×120px透過WebPをサイズ変更なしでPNGに変換してWX.01として同梱。解説画面・関連項目からの遷移でも同じ画像URLを利用。更新後はページ再読込（必要時Ctrl+F5）。
- 5.2.3で報告された公開JSON HTTP 404に対し、解説JSの配置ディレクトリ基準でURLを解決し、全6 JSONを5.2.4に統一。初期700項目マニフェストと既存7項目の本文を解説JSにも同梱（公開JSONと同一内容、解説JS自体は詳細画面を開くまで読み込まない）。公開JSONの404/通信失敗/版・構造不一致時に同梱データへフォールバックし、その旨を明示。TEC SVGも同梱図にフォールバック。将来の追加解説は公開分類JSONを使用するため、必ず正しい階層に配置する。未作成693項目は未作成のまま。実サイトで404となった原因（フォルダ未配置・公開パス・配信遅延等）は未確定。
- Service Worker v5.2.4：同一オリジンのアイコンは必要時にキャッシュ。実際に404が返された場合、古いアイコンを復活させない。通信失敗時は保存済みアイコンのキャッシュを利用可能。実端末・本番SW試験は未実施。
- 導入：ルートのworld500.js、world-encyclopedia.js、sw.js、CHANGELOG.mdを上書き。assets/world-encyclopedia/の6 JSONと既存SVG、およびassets/world-icons/WX.01.pngを相対パスのまま配置。テストファイルは任意。既存アイコンを削除・上書きする必要なし（WX.01を別画像にしたい場合はその画像を配置）。既存700項目、取得コード、認証・学習状態、比較機能、SQL、Actions、メインHTMLの変更なし。並行編集済みJS/SWがあればマージ。probe/collect不要。
- 検証：700 ID照合、既存7解説と元データの同一性、Node構文、模擬ブラウザによる正常配置と全階層404時の解説・一覧・TEC図のフォールバック、GitHub Pages相当のサブディレクトリURL、右上アイコン、4タブ・履歴統計・学習状態モックの回帰。詳細はtest_encyclopedia524.py。実サイトへの直接接続による配置確認はできず、本番・実端末の確認が必要。

---

# Ver.5.2.3 — 世界観測百科事典（基盤・初期7項目）

- 既存700項目を維持し、各観測カード・全項目点検から詳細解説を開けるようにした。百科事典一覧・整備率・検索・分類・未作成・お気に入り・要復習フィルタを追加。
- 基本解説／原理・数式／数値の評価／実務・資格の4タブ。現在値は既存の保存済み観測レコードから表示。未取得時は未取得と表示し、解説を生成しない。観測原典と解説の出典は区別。既存のE案アイコンがカードに存在する場合は同一オリジン画像を再利用、それ以外はID表示。MathMLと自作SVG模式図（TEC）を使用。外部数式ライブラリ・AI API不要。
- 全700 IDの解説マニフェスト、分類別の静的JSON、出典CSV、整備状況CSVを追加。初期7項目（WX.01/02、SW.20、AIR.01、SEA.08/09、FIN.12）は作成中。残り693は未作成。全項目の詳細本文・出典完全照合・過去問照合・検証済み登録は未完了。新規IDは台帳とマニフェストを更新して分類JSONを追加する。
- 数値評価：同一系列・単位・位置・モデル等の保存データ、前日・7日前・30日前（月次年次は既存基準）を比較。明示操作で過去30日／1年分のみ取得（5分メモリキャッシュ、最大20系列・1回5000行）。適用設定済み数値項目は7/30/365日平均（現在日除外）、30日母標準偏差・Zスコア・パーセンタイル・中央値・最大最小、前年同日、欠測区間を結ばない時系列を表示。一般系列は期間70%以上、金融系列は45%以上かつ3標本以上を暫定下限とする。休日も未保存暦日数に含む。公式平年値・季節補正・管理基準判定は未整備。予報と実測を混在させない。公式異常判定として扱わない。
- 学習状態4種・お気に入り・最終操作日時を既存個人状態のworldEncyclopediaに保存。既存portalStore/portalDBと認証同期を利用する設計。画面を開くだけで学習済みにしない。クラウド実同期は未検証。
- PWAのキャッシュバージョンを更新。解説の分類JSON・図は必要時のみ取得しService Workerにキャッシュする構成。オフラインでの実機動作・更新時の旧キャッシュ利用は未検証。メインHTML、既存カタログ、SQL、取得コード、Actions、アイコン、日記の変更なし。別途編集したworld500.js/sw.jsがある場合はマージが必要。
- 試験：Node構文3ファイル、700 IDのマニフェスト一致・初期7項目の関連ID／資格ID／出典リンク形式／図ファイル確認。Playwright模擬統合試験（遅延読込、全4タブ、数式、未取得、関連項目、個人保存モック、同一系列統計、欠測・部分集計、タブ切替、モバイル）と5.2.2既存UI回帰試験合格。出典への本番リンク遷移・実Supabase・本番GitHub Pages・実端末は未確認。
- 導入：5.2.2および5.2.2a適用済みmainを前提にZIP内相対パスのまま追加/上書き。world500.js、sw.jsは上書き、world-encyclopedia.jsとassets/world-encyclopedia/を追加。テスト・CSV・CHANGELOGも同梱。SQL・Actions設定変更・probe/collectは不要（取得処理に変更なし）。配置後にページを再読込し、世界観測の「観測解説」「百科事典・整備率」を確認する。

---

# Ver.5.2.2a — 5.2.1 大気循環指数取得修正（CLM.01–04）

- 5.2.1のAO/AAO/NAO/PNAで旧ASCIIパーサエラー。NOAAの2022-03-03変更通知に従い、公式日次CDAS CSVへ移行。https://www.cpc.ncep.noaa.gov/products/precip/CWlink/teleconnections/daily/scn/ および https://ftp.cpc.ncep.noaa.gov/cwlinks/ 。
- CSVはyear/month/dayと各指数の`*_index_cdas`列を名称で識別。欠測・異常範囲・未来日を保存しない。重複日、誤った指数列、予報列、HTML、行幅不整合を拒否。ヘッダーと取得可能期間をログ出力。既存ID・他8取得グループの処理を保持。
- 5.2.1ワークフローに手動source=`cpc_all`を追加。対象4指数のみ処理する。main / probe / days=31 / source=cpc_all → WORLD_521_ENABLED=true → main / collect / days=31 / source=cpc_all。8グループがprobeのみの場合は別途source=allでcollectする。再実行ではなく新規Run workflowを使用。
- 5.2.2の`world522-recovery.yml`は手動のみ、days=30は復旧対象の希望期間（1–30）。WORLD_522_ENABLEDは新規潮汐観測2項目の保存許可のみ。`world522-tide.yml`の定期実行は毎日14:20 JST、days=7。既存の他取得元は各自のワークフローと許可変数を使用。5.2.1自動実行は毎日07:20 JST、days=7。スケジュールは変更しない。月次/年次統計の5.1.5/5.1.6/5.1.8/5.1.9は週1回。休場日、公開遅延、取得期間の制約、保存制限、未実装のため全項目毎日保存ではない。
- ローカル試験：test_extra521.py 25件合格、test_extra*.py 全220件合格、Python構文・YAML構造・ZIP整合性確認。実CSVへの通信はDNSエラーで未検証。CSV列名は公開利用例で照合。GitHub本番probe、保存、UIは未確認。項目総数・UI・SQL変更なし。
- この差分は5.2.2適用済みを想定した統合CHANGELOG付き。5.2.2未適用なら先に5.2.2を適用し、本差分を最後に上書きする。

---

# Ver.5.2.2 — 欠測診断・既存項目の復旧・大阪潮汐観測

- ユーザー提示179項目を集計：103取得コードあり／76未実装。うち73は5.2.0の全新規項目。選択日の欠測と全期間未保存は同義ではない。
- UI：過去30日、欠測の実装済み全項目を25 ID単位で取得。旧固定source_id制限を廃止。選択日の値と過去参考値を明確に分離。未確認/照会失敗は未保存断定しない。比較基準日・日記/CSV集計には過去参考値を混入しない。
- 新規実装：SEA.08/09（既存ID）。JMA大阪OSの潮位速報・潮位偏差速報を原典固定幅で解析し、時別配列を保存。全24時刻揃う場合のみ日平均、部分値はテキストと時別配列、全欠測は保存しない。観測基準面と推算基準面は分離。原典公表済みの偏差を利用。翌日公表・速報限定、取得可能月のみ。公式仕様 https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/format.html 、地点 https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/genbo.php?stn=OS 。実ファイルURL/通信は未検証。
- 700項目を維持、コード実装626、未実装74。保存済み件数は未確認。
- `world522-recovery.yml`：手動のみ、既存103項目と潮汐2項目の27取得元。probe/collect、days 1〜30、source all/個別。各取得元の既存許可変数を尊重し、GMOは市場データ保存許可未設定ならprobeのみ。実行後に31日間のDB保存行の件数・最終日をログへ出す。DB行の品質までは未確認。旧アダプタの本番通信不具合はログに基づく追加修正が必要。
- `world522-tide.yml`：毎日14:20 JST、`WORLD_522_ENABLED=true` の場合のみ。既存自動取得は変更しない。
- 導入：ZIPの相対パスに従って更新。SQL/HTML/アイコン変更なし。Actions recoveryを main / probe / 30 / all、個別の結果を確認。保存許可の既存変数を必要に応じて設定し、潮汐用WORLD_522_ENABLED=trueを追加。main / collect / 30 / all。過去データは取得元の提供範囲に依存し、すべて30日分は埋まらない。
- ローカル検証：潮汐パーサ5件、復旧制御4件、700項目ブラウザ登録と過去参考値・比較・欠測・フィルター模擬試験、Python/JS/YAML構文、既存台帳698項目一致。実DB・実通信・本番画面未確認。

---

# NEXUS / Study Portal — CHANGELOG

世界観測日誌の更新履歴・導入手順・試験結果をこのファイルへ集約する。新しいバージョンを先頭に追記し、以前の内容は削除しない。過去の個別ファイルは下部に原文を保存している。旧版の導入手順・検証結果は当時の記録であり、現行版へ再適用する指示ではない。

## 5.2.1 — 対円為替・海象・宇宙天気・地域地震・大気循環（700項目）

### 導入・運用
- 5.2.0適用済みmainへ差分ZIPを階層どおり上書き。SQL、メインHTML、アイコンは変更しない。並行編集した観測JSは差分統合する。
- Actions: `.github/workflows/world521-extra.yml`（World Log marine space forex and climate 5.2.1）。main / probe / days=31 / source=all。12取得グループ。
- probe成功後 `WORLD_521_ENABLED=true` をActions repository variablesに登録し、main / collect / days=31 / source=allを新規実行。警告と個別metric coverageを確認する。失敗グループはcollectしないで原因を調査する。
- 定期実行は07:20 JST、既定7日。太陽風は直近24時間配信の中から当日JST00–06時の固定窓を抽出するので、07:20前後の実行が適する。31日分を復元できるわけではない。
- Portalを再読み込みして全700項目点検・増減比較を確認。前日・7日前・30日前、期間統計は従来の前年等比較。赤太字↑/青太字↓/欠測「-」を維持。ptの急変基準は0.25pt、小額対円レートは小数6桁表示。暫定的な表示基準であって科学的警報ではない。
- 既存600台帳行とカタログ項目は維持。登録700、コードあり624、未実装76。本番保存数とは別。日次等512、月次年次188（台帳のperiod_typeによる）。

### 追加100項目
| ID | 項目 | 単位 | 取得元 | 集計定義 |
|---|---|---|---|---|
| FIN.71 | 豪ドル対円 ECB換算（AUD） | 円/AUD | ecb_cross521 | 同一欧州営業日のEUR基準JPY/AUD。独自換算・取引価格ではない |
| FIN.72 | カナダドル対円 ECB換算（CAD） | 円/CAD | ecb_cross521 | 同一欧州営業日のEUR基準JPY/CAD。独自換算・取引価格ではない |
| FIN.73 | スイスフラン対円 ECB換算（CHF） | 円/CHF | ecb_cross521 | 同一欧州営業日のEUR基準JPY/CHF。独自換算・取引価格ではない |
| FIN.74 | 人民元対円 ECB換算（CNY） | 円/CNY | ecb_cross521 | 同一欧州営業日のEUR基準JPY/CNY。独自換算・取引価格ではない |
| FIN.75 | 香港ドル対円 ECB換算（HKD） | 円/HKD | ecb_cross521 | 同一欧州営業日のEUR基準JPY/HKD。独自換算・取引価格ではない |
| FIN.76 | シンガポールドル対円 ECB換算（SGD） | 円/SGD | ecb_cross521 | 同一欧州営業日のEUR基準JPY/SGD。独自換算・取引価格ではない |
| FIN.77 | 韓国ウォン対円 ECB換算（KRW） | 円/KRW | ecb_cross521 | 同一欧州営業日のEUR基準JPY/KRW。独自換算・取引価格ではない |
| FIN.78 | インドルピー対円 ECB換算（INR） | 円/INR | ecb_cross521 | 同一欧州営業日のEUR基準JPY/INR。独自換算・取引価格ではない |
| FIN.79 | インドネシアルピア対円 ECB換算（IDR） | 円/IDR | ecb_cross521 | 同一欧州営業日のEUR基準JPY/IDR。独自換算・取引価格ではない |
| FIN.80 | マレーシアリンギット対円 ECB換算（MYR） | 円/MYR | ecb_cross521 | 同一欧州営業日のEUR基準JPY/MYR。独自換算・取引価格ではない |
| FIN.81 | タイバーツ対円 ECB換算（THB） | 円/THB | ecb_cross521 | 同一欧州営業日のEUR基準JPY/THB。独自換算・取引価格ではない |
| FIN.82 | フィリピンペソ対円 ECB換算（PHP） | 円/PHP | ecb_cross521 | 同一欧州営業日のEUR基準JPY/PHP。独自換算・取引価格ではない |
| FIN.83 | NZドル対円 ECB換算（NZD） | 円/NZD | ecb_cross521 | 同一欧州営業日のEUR基準JPY/NZD。独自換算・取引価格ではない |
| FIN.84 | スウェーデンクローナ対円 ECB換算（SEK） | 円/SEK | ecb_cross521 | 同一欧州営業日のEUR基準JPY/SEK。独自換算・取引価格ではない |
| FIN.85 | ノルウェークローネ対円 ECB換算（NOK） | 円/NOK | ecb_cross521 | 同一欧州営業日のEUR基準JPY/NOK。独自換算・取引価格ではない |
| FIN.86 | デンマーククローネ対円 ECB換算（DKK） | 円/DKK | ecb_cross521 | 同一欧州営業日のEUR基準JPY/DKK。独自換算・取引価格ではない |
| FIN.87 | ポーランドズロチ対円 ECB換算（PLN） | 円/PLN | ecb_cross521 | 同一欧州営業日のEUR基準JPY/PLN。独自換算・取引価格ではない |
| FIN.88 | チェココルナ対円 ECB換算（CZK） | 円/CZK | ecb_cross521 | 同一欧州営業日のEUR基準JPY/CZK。独自換算・取引価格ではない |
| FIN.89 | ハンガリーフォリント対円 ECB換算（HUF） | 円/HUF | ecb_cross521 | 同一欧州営業日のEUR基準JPY/HUF。独自換算・取引価格ではない |
| FIN.90 | ルーマニアレウ対円 ECB換算（RON） | 円/RON | ecb_cross521 | 同一欧州営業日のEUR基準JPY/RON。独自換算・取引価格ではない |
| FIN.91 | アイスランドクローナ対円 ECB換算（ISK） | 円/ISK | ecb_cross521 | 同一欧州営業日のEUR基準JPY/ISK。独自換算・取引価格ではない |
| FIN.92 | メキシコペソ対円 ECB換算（MXN） | 円/MXN | ecb_cross521 | 同一欧州営業日のEUR基準JPY/MXN。独自換算・取引価格ではない |
| FIN.93 | ブラジルレアル対円 ECB換算（BRL） | 円/BRL | ecb_cross521 | 同一欧州営業日のEUR基準JPY/BRL。独自換算・取引価格ではない |
| FIN.94 | 南アフリカランド対円 ECB換算（ZAR） | 円/ZAR | ecb_cross521 | 同一欧州営業日のEUR基準JPY/ZAR。独自換算・取引価格ではない |
| FIN.95 | トルコリラ対円 ECB換算（TRY） | 円/TRY | ecb_cross521 | 同一欧州営業日のEUR基準JPY/TRY。独自換算・取引価格ではない |
| FIN.96 | イスラエルシェケル対円 ECB換算（ILS） | 円/ILS | ecb_cross521 | 同一欧州営業日のEUR基準JPY/ILS。独自換算・取引価格ではない |
| FIN.97 | 米国債5年 名目−実質パー利回り差 | pt | treasury_spread521 | 米国市場日の同年限名目−実質パー利回り。期待インフレの参考指標で厳密な予測ではない |
| FIN.98 | 米国債7年 名目−実質パー利回り差 | pt | treasury_spread521 | 米国市場日の同年限名目−実質パー利回り。期待インフレの参考指標で厳密な予測ではない |
| FIN.99 | 米国債10年 名目−実質パー利回り差 | pt | treasury_spread521 | 米国市場日の同年限名目−実質パー利回り。期待インフレの参考指標で厳密な予測ではない |
| FIN.100 | 米国債20年 名目−実質パー利回り差 | pt | treasury_spread521 | 米国市場日の同年限名目−実質パー利回り。期待インフレの参考指標で厳密な予測ではない |
| FIN.101 | 米国債30年 名目−実質パー利回り差 | pt | treasury_spread521 | 米国市場日の同年限名目−実質パー利回り。期待インフレの参考指標で厳密な予測ではない |
| SW.21 | 太陽風速度 早朝平均 | km/s | solar_plasma521 | JST 00:00–06:00の主衛星1分値の平均 |
| SW.22 | 太陽風速度 早朝最大 | km/s | solar_plasma521 | JST 00:00–06:00の主衛星1分値の最大 |
| SW.23 | 太陽風陽子密度 早朝平均 | 個/cm³ | solar_plasma521 | JST 00:00–06:00の主衛星1分値の平均 |
| SW.24 | 太陽風陽子密度 早朝最大 | 個/cm³ | solar_plasma521 | JST 00:00–06:00の主衛星1分値の最大 |
| SW.25 | 太陽風陽子温度 早朝平均 | K | solar_plasma521 | JST 00:00–06:00の主衛星1分値の平均 |
| SW.26 | 太陽風陽子動圧 早朝平均 | nPa | solar_plasma521 | JST 00:00–06:00の主衛星1分値の平均 |
| SW.27 | 惑星間磁場Bt 早朝平均 | nT | solar_mag521 | JST 00:00–06:00の主衛星1分値：惑星間磁場Bt 早朝平均 |
| SW.28 | 惑星間磁場Bt 早朝最大 | nT | solar_mag521 | JST 00:00–06:00の主衛星1分値：惑星間磁場Bt 早朝最大 |
| SW.29 | 惑星間磁場Bz GSM 早朝平均 | nT | solar_mag521 | JST 00:00–06:00の主衛星1分値：惑星間磁場Bz GSM 早朝平均 |
| SW.30 | 惑星間磁場Bz GSM 早朝最小 | nT | solar_mag521 | JST 00:00–06:00の主衛星1分値：惑星間磁場Bz GSM 早朝最小 |
| SW.31 | 惑星間磁場By GSM 早朝平均 | nT | solar_mag521 | JST 00:00–06:00の主衛星1分値：惑星間磁場By GSM 早朝平均 |
| SW.32 | 南向き磁場Bz 早朝時間割合 | % | solar_mag521 | JST 00:00–06:00の主衛星1分値：南向き磁場Bz 早朝時間割合 |
| SW.33 | 黒点総面積 | 百万分の太陽半球 | solar_daily521 | NOAA Daily Solar Data 原典UTC暦日 |
| SW.34 | 新活動領域数 | 件 | solar_daily521 | NOAA Daily Solar Data 原典UTC暦日 |
| SW.35 | C級X線フレア数 | 件 | solar_daily521 | NOAA Daily Solar Data 原典UTC暦日 |
| SW.36 | M級X線フレア数 | 件 | solar_daily521 | NOAA Daily Solar Data 原典UTC暦日 |
| SW.37 | X級X線フレア数 | 件 | solar_daily521 | NOAA Daily Solar Data 原典UTC暦日 |
| SW.38 | 光学フレア S級件数 | 件 | solar_daily521 | NOAA Daily Solar Data 原典UTC暦日 |
| SW.39 | 光学フレア 1級件数 | 件 | solar_daily521 | NOAA Daily Solar Data 原典UTC暦日 |
| SW.40 | 光学フレア 2級件数 | 件 | solar_daily521 | NOAA Daily Solar Data 原典UTC暦日 |
| SW.41 | 光学フレア 3級件数 | 件 | solar_daily521 | NOAA Daily Solar Data 原典UTC暦日 |
| SEA.37 | 大阪湾モデル 海面水温 日最低 | ℃ | marine_osaka521 | 24時刻の最小 |
| SEA.38 | 大阪湾モデル 海面水温 日最高 | ℃ | marine_osaka521 | 24時刻の最大 |
| SEA.39 | 大阪湾モデル 海流速度 日最大 | m/s | marine_osaka521 | 24時刻の最大 |
| SEA.40 | 大阪湾モデル 海流東向き成分 日平均 | m/s | marine_osaka521 | 流れの向かう方向を東西・南北成分に分解し24時刻平均 |
| SEA.41 | 大阪湾モデル 海流北向き成分 日平均 | m/s | marine_osaka521 | 流れの向かう方向を東西・南北成分に分解し24時刻平均 |
| SEA.42 | 大阪湾モデル 風浪波向 円平均 | ° | marine_osaka521 | 24時刻円平均・波の来る方向 |
| SEA.43 | 大阪湾モデル うねり波向 円平均 | ° | marine_osaka521 | 24時刻円平均・波の来る方向 |
| SEA.44 | 大阪湾モデル 全球平均海面基準 海面高度 日最低 | m | marine_osaka521 | 24時刻の海面高度集計。潮位表・実測ではない |
| SEA.45 | 大阪湾モデル 全球平均海面基準 海面高度 日最高 | m | marine_osaka521 | 24時刻の海面高度集計。潮位表・実測ではない |
| SEA.46 | 大阪湾モデル 全球平均海面基準 海面高度 日較差 | m | marine_osaka521 | 24時刻の海面高度集計。潮位表・実測ではない |
| SEA.47 | 大阪湾モデル 気圧による海面高度変化 日平均 | m | marine_osaka521 | 逆気圧効果24時刻平均（海面高度に含まれる成分） |
| SEA.48 | 大阪湾モデル 深海波近似 波形勾配 日平均 | 無次元 | marine_osaka521 | H/(gT²/2π) の平均・深海波近似参考値、浅海では適用に注意 |
| SEA.49 | 紀伊水道沖モデル 有義波高 日平均 | m | marine_kii521 | 紀伊水道沖の24時刻平均 |
| SEA.50 | 紀伊水道沖モデル 全波平均周期 日平均 | s | marine_kii521 | 紀伊水道沖の24時刻平均 |
| SEA.51 | 紀伊水道沖モデル 波向 円平均 | ° | marine_kii521 | 紀伊水道沖の24時刻円平均 |
| SEA.52 | 紀伊水道沖モデル うねり波高 日平均 | m | marine_kii521 | 紀伊水道沖の24時刻平均 |
| SEA.53 | 紀伊水道沖モデル うねり周期 日平均 | s | marine_kii521 | 紀伊水道沖の24時刻平均 |
| SEA.54 | 紀伊水道沖モデル 海面水温 日平均 | ℃ | marine_kii521 | 紀伊水道沖の24時刻平均 |
| SEA.55 | 紀伊水道沖モデル 海流速度 日平均 | m/s | marine_kii521 | 紀伊水道沖の24時刻平均 |
| SEA.56 | 紀伊水道沖モデル 海流方向 速度加重円平均 | ° | marine_kii521 | 流れの向かう方向を速度で加重した円平均 |
| EQ.26 | アラスカ周辺 固定矩形 M4.5以上地震数 | 件 | usgs_regions521 | JST完了日、M≥4.5、緯度[50,72)経度[-180,-130)、M4.5以上地震数。行政境界ではない |
| EQ.27 | アラスカ周辺 固定矩形 M4.5以上最大M | M | usgs_regions521 | JST完了日、M≥4.5、緯度[50,72)経度[-180,-130)、M4.5以上最大M。行政境界ではない |
| EQ.28 | カリフォルニア周辺 固定矩形 M4.5以上地震数 | 件 | usgs_regions521 | JST完了日、M≥4.5、緯度[32,42)経度[-125,-114)、M4.5以上地震数。行政境界ではない |
| EQ.29 | カリフォルニア周辺 固定矩形 M4.5以上最大M | M | usgs_regions521 | JST完了日、M≥4.5、緯度[32,42)経度[-125,-114)、M4.5以上最大M。行政境界ではない |
| EQ.30 | 中米周辺 固定矩形 M4.5以上地震数 | 件 | usgs_regions521 | JST完了日、M≥4.5、緯度[7,24)経度[-105,-77)、M4.5以上地震数。行政境界ではない |
| EQ.31 | 中米周辺 固定矩形 M4.5以上最大M | M | usgs_regions521 | JST完了日、M≥4.5、緯度[7,24)経度[-105,-77)、M4.5以上最大M。行政境界ではない |
| EQ.32 | アンデス西岸周辺 固定矩形 M4.5以上地震数 | 件 | usgs_regions521 | JST完了日、M≥4.5、緯度[-56,7)経度[-82,-65)、M4.5以上地震数。行政境界ではない |
| EQ.33 | アンデス西岸周辺 固定矩形 M4.5以上最大M | M | usgs_regions521 | JST完了日、M≥4.5、緯度[-56,7)経度[-82,-65)、M4.5以上最大M。行政境界ではない |
| EQ.34 | アイスランド周辺 固定矩形 M4.5以上地震数 | 件 | usgs_regions521 | JST完了日、M≥4.5、緯度[63,68)経度[-26,-12)、M4.5以上地震数。行政境界ではない |
| EQ.35 | アイスランド周辺 固定矩形 M4.5以上最大M | M | usgs_regions521 | JST完了日、M≥4.5、緯度[63,68)経度[-26,-12)、M4.5以上最大M。行政境界ではない |
| EQ.36 | 地中海周辺 固定矩形 M4.5以上地震数 | 件 | usgs_regions521 | JST完了日、M≥4.5、緯度[30,46)経度[-6,40)、M4.5以上地震数。行政境界ではない |
| EQ.37 | 地中海周辺 固定矩形 M4.5以上最大M | M | usgs_regions521 | JST完了日、M≥4.5、緯度[30,46)経度[-6,40)、M4.5以上最大M。行政境界ではない |
| EQ.38 | ヒマラヤ周辺 固定矩形 M4.5以上地震数 | 件 | usgs_regions521 | JST完了日、M≥4.5、緯度[25,37)経度[65,100)、M4.5以上地震数。行政境界ではない |
| EQ.39 | ヒマラヤ周辺 固定矩形 M4.5以上最大M | M | usgs_regions521 | JST完了日、M≥4.5、緯度[25,37)経度[65,100)、M4.5以上最大M。行政境界ではない |
| EQ.40 | 台湾周辺 固定矩形 M4.5以上地震数 | 件 | usgs_regions521 | JST完了日、M≥4.5、緯度[21,26)経度[119,122)、M4.5以上地震数。行政境界ではない |
| EQ.41 | 台湾周辺 固定矩形 M4.5以上最大M | M | usgs_regions521 | JST完了日、M≥4.5、緯度[21,26)経度[119,122)、M4.5以上最大M。行政境界ではない |
| EQ.42 | インドネシア周辺 固定矩形 M4.5以上地震数 | 件 | usgs_regions521 | JST完了日、M≥4.5、緯度[-11,5)経度[95,141)、M4.5以上地震数。行政境界ではない |
| EQ.43 | インドネシア周辺 固定矩形 M4.5以上最大M | M | usgs_regions521 | JST完了日、M≥4.5、緯度[-11,5)経度[95,141)、M4.5以上最大M。行政境界ではない |
| EQ.44 | フィリピン周辺 固定矩形 M4.5以上地震数 | 件 | usgs_regions521 | JST完了日、M≥4.5、緯度[5,21)経度[116,130)、M4.5以上地震数。行政境界ではない |
| EQ.45 | フィリピン周辺 固定矩形 M4.5以上最大M | M | usgs_regions521 | JST完了日、M≥4.5、緯度[5,21)経度[116,130)、M4.5以上最大M。行政境界ではない |
| EQ.46 | ニュージーランド周辺 固定矩形 M4.5以上地震数 | 件 | usgs_regions521 | JST完了日、M≥4.5、緯度[-49,-33)経度[165,180)、M4.5以上地震数。行政境界ではない |
| EQ.47 | ニュージーランド周辺 固定矩形 M4.5以上最大M | M | usgs_regions521 | JST完了日、M≥4.5、緯度[-49,-33)経度[165,180)、M4.5以上最大M。行政境界ではない |
| EQ.48 | トンガ・フィジー東方周辺 固定矩形 M4.5以上地震数 | 件 | usgs_regions521 | JST完了日、M≥4.5、緯度[-30,-12)経度[-180,-170)、M4.5以上地震数。行政境界ではない |
| EQ.49 | トンガ・フィジー東方周辺 固定矩形 M4.5以上最大M | M | usgs_regions521 | JST完了日、M≥4.5、緯度[-30,-12)経度[-180,-170)、M4.5以上最大M。行政境界ではない |
| CLM.01 | 北極振動 AO 日指数 | 指数 | cpc_ao521 | NOAA CPC 正規化日指数（原典日、解析値） |
| CLM.02 | 南極振動 AAO 日指数 | 指数 | cpc_aao521 | NOAA CPC 正規化日指数（原典日、解析値） |
| CLM.03 | 北大西洋振動 NAO 日指数 | 指数 | cpc_nao521 | NOAA CPC 正規化日指数（原典日、解析値） |
| CLM.04 | 太平洋・北米パターン PNA 日指数 | 指数 | cpc_pna521 | NOAA CPC 正規化日指数（原典日、解析値） |

### 原典・運用制約
- ECB: https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html / https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html 。対円は同一営業日のEUR基準値から独自換算、取引・終値ではない。ECB帰属と独自換算を明示。休場日の値は作らない。
- Marine: https://open-meteo.com/en/docs/marine-weather-api 。非商用のモデル予報。モデル提供元とOpen-Meteoに帰属。大阪湾・紀伊水道沖は指定座標近傍の海格子で、観測所実測でも航海用でもない。全球平均海面基準は大阪の潮位表と別。単位不明・無効値は項目単位で除外。海流km/hはm/sに正規換算。
- NOAA SWPC: https://www.spaceweather.gov/products/solar-wind / https://services.swpc.noaa.gov/text/daily-solar-indices.txt 。太陽風早朝は360分中324以上の有効分がある場合に保存し、360未満は比較対象外。太陽活動日次は原典UTC日。欠測コードは保存しない。
- USGS: https://earthquake.usgs.gov/fdsnws/event/1/ 。全球M4.5以上の取得完全性を件数で検証したうえで、固定矩形のJST完了日別に集計。地域名は矩形の通称、行政境界ではない。0件は有効な完了日カタログでのみ保存し、最大Mは地震なしなら欠測。
- Treasury: https://home.treasury.gov/treasury-daily-interest-rate-xml-feed 。同一米国市場日・同一年限の名目と実質パー利回り差。期待インフレの参考であり厳密な予測ではない。片方欠測なら保存しない。
- NOAA CPC: https://ftp.cpc.ncep.noaa.gov/cwlinks/ 。AO/AAO/NAO/PNA日指数の公式ファイル名と定義ページを確認。ASCII実ファイルの通信・列形式の本番検証は未実施。
- 31日取得はECB・USGS・Treasury・CPCなどの提供範囲内。海象は最大3日先を含む予報で過去の観測に代用しない。太陽活動日次の提供は約30日。太陽風は直近24時間のみ。欠測・提供休止・将来値は偽造しない。既存の保存制限は維持する。

### 試験結果
- 新規19件を含む拡張取得テスト214件、基本13件、expanded10件、潮位4件、合計241件合格。天文ライブラリ依存試験はライブラリ未導入のため未実行。
- Chromium/Playwright合成データ試験：700項目全登録、624項目の模擬値表示、76未実装項目表示、1/7/30日比較、月年比較、単位・系列不一致除外、赤青矢印、風向循環差、部分データ比較除外、小額為替表示、絞り込み、通信失敗の分離、スマホ幅DOMが合格。
- CSV/JSON/UIの旧600行一致、700 ID・名称完全重複なし、YAMLのmatrixと全12取得元一致、Python/JS構文合格。意味上の重複は定義・地域・時間窓を区別したが全科学的同義性は未証明。
- ローカル実通信はDNS解決失敗のため未検証。API実応答、Supabase実保存、実端末はGitHubとPortalで確認が必要。配信仕様・無料枠は変更され得るため、Actions/Supabase利用量を点検する。

## 5.2.0 — 日次観測・河川モデル・地震・米国債金利

### 導入手順
1. 5.1.9適用済みのmainへ差分ZIPの階層を保持してアップロード。SQL・HTML・アイコン変更なし。並行編集したworld500.js / world500-catalog.js / sw.jsは差分統合する。
2. Actions > world520-extra.yml > Run workflow: main / probe / days=31 / source=all。9グループ。個別欠測警告を確認する。
3. 取得試験成功後、Actions variablesでWORLD_520_ENABLED=trueを追加する。
4. 同じworkflowを新規実行: main / collect / days=31 / source=all。定期取得は毎日07:33 JST、直近7日分（予報は別の上限）。
5. Portalを再読み込みし全600項目点検・増減比較を確認。

### 変更内容・制限
- 73日次指標を追加。600項目登録・524取得コード実装（未検証・既存保存保留含む）・76未実装。旧527項目の台帳およびカタログ全件維持。期間統計188項目、その他412項目。
- 気象・大気環境は最大3日予報（JST）、河川は最大7日予報（UTC原典日）、USGSは完了したJST日を最大31日、米国債金利は米国市場日を最大31暦日取得する。定期取得は7日指定。休日・欠測は埋めない。
- GloFASは流量予報のアンサンブル中央値と四分位範囲。要求座標は公的な河川周辺の近似地点で、モデル選択河道と実河川の一致は未検証。観測局の水位・流量を代替せず、別IDを採番。複数地点で同一モデル格子なら重複レコードを除外。
- USGSはM4.5以上全球、M3以上日本周辺固定矩形のカタログ速報に限定。完全な検索件数確認後だけゼロ件を記録。深さ中央値・最大Mは該当なしなら欠測。
- 米国財務省XMLは市場日・原典値を保持。既存の米国10年名目金利は追加せず、同じXML内の値は利回り差計算だけに使用。XMLの実応答は未確認。
- Open-MeteoはCC BY 4.0データ・非商用無料API（帰属表示）。USGSおよび米財務省を出典表示。API実通信はDNS解決失敗のため未検証。CO2・メタン等のモデル提供有無、Treasury XML実列名、GloFAS河道の同定、本番保存は未検証。
- 新規単体試験15件、拡張取得処理195件＋collect 13件＋expanded 10件＋tide 4件＝222件合格。初回ブラウザ合成試験で600項目・524実装項目・76未実装・前日/7日/30日比較・モバイルDOM合格。河川候補名称更新後の再試験はタイムアウトの場合未確認。旧天文依存試験未実行。
- 意味上の完全重複排除は保証しない。ID・名称と旧台帳維持は機械照合済み。

### 新規73項目

| ID | 項目 | 単位 | 取得元 |
|---|---|---|---|
| WX.53 | 体感温度 日最低 | ℃ | om_surface520 |
| WX.54 | 体感温度 日最高 | ℃ | om_surface520 |
| WX.55 | 相対湿度 日最低 | % | om_surface520 |
| WX.56 | 相対湿度 日最高 | % | om_surface520 |
| WX.57 | 視程 日最低 | m | om_surface520 |
| WX.58 | 海面更正気圧 日最低 | hPa | om_surface520 |
| WX.59 | 海面更正気圧 日最高 | hPa | om_surface520 |
| WX.60 | 全雲量10%以下の時刻数 | h | om_surface520 |
| WX.61 | 弱風時刻数（0.5m/s未満） | h | om_surface520 |
| WX.62 | 10m突風速度 日平均 | m/s | om_surface520 |
| UP.46 | 925hPa風速 日最大 | m/s | om_upper520 |
| UP.47 | 850hPa風速 日最大 | m/s | om_upper520 |
| UP.48 | 700hPa風速 日最大 | m/s | om_upper520 |
| UP.49 | 500hPa風速 日最大 | m/s | om_upper520 |
| UP.50 | 300hPa風速 日最大 | m/s | om_upper520 |
| UP.51 | 925hPa気温 日較差 | ℃ | om_upper520 |
| UP.52 | 850hPa気温 日較差 | ℃ | om_upper520 |
| UP.53 | 700hPa気温 日較差 | ℃ | om_upper520 |
| UP.54 | 500hPa気温 日較差 | ℃ | om_upper520 |
| UP.55 | 300hPa気温 日較差 | ℃ | om_upper520 |
| UP.56 | 850hPaジオポテンシャル高度 日較差 | m | om_upper520 |
| UP.57 | 700hPaジオポテンシャル高度 日較差 | m | om_upper520 |
| UP.58 | 500hPaジオポテンシャル高度 日較差 | m | om_upper520 |
| UP.59 | 300hPaジオポテンシャル高度 日較差 | m | om_upper520 |
| AIR.24 | 地表付近CO₂モデル濃度 日平均 | ppm | om_air520 |
| AIR.25 | 地表付近メタンモデル濃度 日平均 | μg/m³ | om_air520 |
| AIR.26 | 晴天仮定UV指数 日最大 | 指数 | om_air520 |
| AIR.27 | ダストモデル濃度 日最大 | μg/m³ | om_air520 |
| AIR.28 | UV指数6以上の時刻数 | h | om_air520 |
| AIR.29 | オゾン 日内最大8時間平均 | μg/m³ | om_air520 |
| WND.07 | 地上80m風速 日最大 | m/s | om_windsoil520 |
| WND.08 | 地上120m風速 日最大 | m/s | om_windsoil520 |
| WND.09 | 地上180m風速 日最大 | m/s | om_windsoil520 |
| SOIL.17 | 地温54cm 日較差 | ℃ | om_windsoil520 |
| SOIL.18 | 土壌水分27–81cm 日較差 | m³/m³ | om_windsoil520 |
| RIV.17 | 淀川下流付近 GloFAS流量予報中央値 | m³/s | glofas520 |
| RIV.18 | 淀川下流付近 GloFAS流量予報四分位範囲 | m³/s | glofas520 |
| RIV.19 | 木津川・木津付近 GloFAS流量予報中央値 | m³/s | glofas520 |
| RIV.20 | 木津川・木津付近 GloFAS流量予報四分位範囲 | m³/s | glofas520 |
| RIV.21 | 桂川・嵐山付近 GloFAS流量予報中央値 | m³/s | glofas520 |
| RIV.22 | 桂川・嵐山付近 GloFAS流量予報四分位範囲 | m³/s | glofas520 |
| RIV.23 | 宇治川・宇治付近 GloFAS流量予報中央値 | m³/s | glofas520 |
| RIV.24 | 宇治川・宇治付近 GloFAS流量予報四分位範囲 | m³/s | glofas520 |
| EQ.16 | 全球 M5以上地震数 | 件 | usgs_world520 |
| EQ.17 | 全球 M6以上地震数 | 件 | usgs_world520 |
| EQ.18 | 全球 M7以上地震数 | 件 | usgs_world520 |
| EQ.19 | 全球 M4.5以上 浅発地震数（70km未満） | 件 | usgs_world520 |
| EQ.20 | 全球 M4.5以上 中深発地震数（70–300km未満） | 件 | usgs_world520 |
| EQ.21 | 全球 M4.5以上 深発地震数（300km以上） | 件 | usgs_world520 |
| EQ.22 | 全球 M4.5以上 地震深さ中央値 | km | usgs_world520 |
| EQ.23 | 日本周辺固定矩形 M4以上地震数 | 件 | usgs_japan520 |
| EQ.24 | 日本周辺固定矩形 M5以上地震数 | 件 | usgs_japan520 |
| EQ.25 | 日本周辺固定矩形 最大マグニチュード（M3以上） | M | usgs_japan520 |
| FIN.51 | 米国債1か月パー利回り | % | treasury_nom520 |
| FIN.52 | 米国債2か月パー利回り | % | treasury_nom520 |
| FIN.53 | 米国債3か月パー利回り | % | treasury_nom520 |
| FIN.54 | 米国債4か月パー利回り | % | treasury_nom520 |
| FIN.55 | 米国債6か月パー利回り | % | treasury_nom520 |
| FIN.56 | 米国債1年パー利回り | % | treasury_nom520 |
| FIN.57 | 米国債2年パー利回り | % | treasury_nom520 |
| FIN.58 | 米国債3年パー利回り | % | treasury_nom520 |
| FIN.59 | 米国債5年パー利回り | % | treasury_nom520 |
| FIN.60 | 米国債7年パー利回り | % | treasury_nom520 |
| FIN.61 | 米国債20年パー利回り | % | treasury_nom520 |
| FIN.62 | 米国債30年パー利回り | % | treasury_nom520 |
| FIN.68 | 米国債10年−2年利回り差 | pt | treasury_nom520 |
| FIN.69 | 米国債10年−3か月利回り差 | pt | treasury_nom520 |
| FIN.70 | 米国債30年−5年利回り差 | pt | treasury_nom520 |
| FIN.63 | 米国債5年実質パー利回り | % | treasury_real520 |
| FIN.64 | 米国債7年実質パー利回り | % | treasury_real520 |
| FIN.65 | 米国債10年実質パー利回り | % | treasury_real520 |
| FIN.66 | 米国債20年実質パー利回り | % | treasury_real520 |
| FIN.67 | 米国債30年実質パー利回り | % | treasury_real520 |

### 公式資料
- https://open-meteo.com/en/docs/dwd-api
- https://open-meteo.com/en/docs/air-quality-api
- https://open-meteo.com/en/docs/flood-api
- https://earthquake.usgs.gov/fdsnws/event/1/
- https://home.treasury.gov/treasury-daily-interest-rate-xml-feed

## 5.1.9 — 天然資源・環境経済・国際貿易・都市交通・公衆衛生

### 導入（現行版）
1. 5.1.8を適用済みのmainに差分ZIPの階層を保ってアップロードする。SQL、HTML、アイコン、既存学習・日記データは変更しない。並行編集したworld500.js、world500-catalog.js、sw.jsがあれば差分統合する。
2. Actions > world519-extra.yml > Run workflow: main / probe / periods=5 / source=all。11グループ。各指標の対象年・値・SAVE/PROBE ONLY・警告を確認。緑だけでは全項目成功を保証しない。
3. Settings > Secrets and variables > Actions > Variables: WORLD_519_ENABLED=trueを追加（他の変数やSecretは変更しない）。
4. 同じworkflowを新規実行: main / collect / periods=5 / source=all。利用条件保留12項目は保存しない。週次自動実行は金曜07:13 JST（木曜22:13 UTC）。
5. Portalを再読込し、全527項目の点検・増減比較を確認。日次は前日・7日前・30日前、月次は前月と前年同月、年次は前年。未取得は「-」。本番での保存値を確認する。

### 変更内容
- 旧471項目の台帳・カタログを変更せず、新規56項目（年次）を追加。全527項目、取得コード451項目（保存保留・未接続を含む）、未実装76項目。28分類。日次等339項目、期間統計188項目。500項目という設計数を突破したが、500項目の本番保存を達成したわけではない。
- 既存増減比較・全項目点検・日記の期間統計分離・既存取得コードを維持。新規3分類RES、TRD、URB。
- WDI日本全国・過去15年間から最大5有効年を取得。原典対象年を保存し、当日値に転記しない。旧データしか存在しない場合は原典の対象年を明示する。暦年の終了日で索引。レントは経済的資源収益で採掘量ではない。PM2.5超過割合は原典旧基準、現在のWHO基準に読み替えない。鉄道・自然資源・生物多様性等は更新が古いことがある。
- WDI API: https://datahelpdesk.worldbank.org/knowledgebase/articles/889392 。利用条件: https://data.worldbank.org/summary-terms-of-use 。44指標は個別ページのCC BY 4.0表示を確認した上で保存許可対象、12指標は個別または第三者条件確認まで保存保留。CC BY表示は追加条件すべての確認を意味しない。帰属・出典を保存。

### 新規項目一覧
| ID | 指標 | WDIコード | 単位 | 保存 |
|---|---|---|---|---|
| RES.01 | 天然資源レント総額の対GDP比 | [NY.GDP.TOTL.RT.ZS](https://data.worldbank.org/indicator/NY.GDP.TOTL.RT.ZS) | % | 許可対象 |
| RES.02 | 石油レントの対GDP比 | [NY.GDP.PETR.RT.ZS](https://data.worldbank.org/indicator/NY.GDP.PETR.RT.ZS) | % | 許可対象 |
| RES.03 | 天然ガスレントの対GDP比 | [NY.GDP.NGAS.RT.ZS](https://data.worldbank.org/indicator/NY.GDP.NGAS.RT.ZS) | % | 許可対象 |
| RES.04 | 石炭レントの対GDP比 | [NY.GDP.COAL.RT.ZS](https://data.worldbank.org/indicator/NY.GDP.COAL.RT.ZS) | % | 許可対象 |
| RES.05 | 鉱物レントの対GDP比 | [NY.GDP.MINR.RT.ZS](https://data.worldbank.org/indicator/NY.GDP.MINR.RT.ZS) | % | 許可対象 |
| RES.06 | 森林レントの対GDP比 | [NY.GDP.FRST.RT.ZS](https://data.worldbank.org/indicator/NY.GDP.FRST.RT.ZS) | % | 許可対象 |
| FIN.41 | 名目国民総所得 GNI | [NY.GNP.MKTP.CD](https://data.worldbank.org/indicator/NY.GNP.MKTP.CD) | USD | 許可対象 |
| FIN.42 | 1人当たりGNI（Atlas方式） | [NY.GNP.PCAP.CD](https://data.worldbank.org/indicator/NY.GNP.PCAP.CD) | USD/人 | 許可対象 |
| FIN.43 | 1人当たり実質GDP成長率 | [NY.GDP.PCAP.KD.ZG](https://data.worldbank.org/indicator/NY.GDP.PCAP.KD.ZG) | % | 許可対象 |
| FIN.44 | 一般政府最終消費支出対GDP比 | [NE.CON.GOVT.ZS](https://data.worldbank.org/indicator/NE.CON.GOVT.ZS) | % | 許可対象 |
| FIN.45 | 民間部門向け国内信用対GDP比 | [FS.AST.PRVT.GD.ZS](https://data.worldbank.org/indicator/FS.AST.PRVT.GD.ZS) | % | 許可対象 |
| FIN.46 | 国内上場企業時価総額対GDP比 | [CM.MKT.LCAP.GD.ZS](https://data.worldbank.org/indicator/CM.MKT.LCAP.GD.ZS) | % | 保留 |
| FIN.47 | 政府税収対GDP比 | [GC.TAX.TOTL.GD.ZS](https://data.worldbank.org/indicator/GC.TAX.TOTL.GD.ZS) | % | 保留 |
| FIN.48 | 政府歳入（交付金除外）対GDP比 | [GC.REV.XGRT.GD.ZS](https://data.worldbank.org/indicator/GC.REV.XGRT.GD.ZS) | % | 保留 |
| FIN.49 | 財・サービス純輸出の対GDP比 | [NE.RSB.GNFS.ZS](https://data.worldbank.org/indicator/NE.RSB.GNFS.ZS) | % | 許可対象 |
| FIN.50 | 対外直接投資純流出対GDP比 | [BM.KLT.DINV.WD.GD.ZS](https://data.worldbank.org/indicator/BM.KLT.DINV.WD.GD.ZS) | % | 許可対象 |
| TRD.01 | 商品輸出総額 | [TX.VAL.MRCH.CD.WT](https://data.worldbank.org/indicator/TX.VAL.MRCH.CD.WT) | USD | 許可対象 |
| TRD.02 | 商品輸入総額 | [TM.VAL.MRCH.CD.WT](https://data.worldbank.org/indicator/TM.VAL.MRCH.CD.WT) | USD | 許可対象 |
| TRD.03 | サービス貿易総額対GDP比 | [BG.GSR.NFSV.GD.ZS](https://data.worldbank.org/indicator/BG.GSR.NFSV.GD.ZS) | % | 許可対象 |
| TRD.04 | 商品交易条件指数（2015年=100） | [TT.PRI.MRCH.XD.WD](https://data.worldbank.org/indicator/TT.PRI.MRCH.XD.WD) | 指数 | 保留 |
| TRD.05 | 商品輸出に占める食料品割合 | [TX.VAL.FOOD.ZS.UN](https://data.worldbank.org/indicator/TX.VAL.FOOD.ZS.UN) | % | 保留 |
| TRD.06 | 商品輸入に占める食料品割合 | [TM.VAL.FOOD.ZS.UN](https://data.worldbank.org/indicator/TM.VAL.FOOD.ZS.UN) | % | 保留 |
| TRD.07 | 商品輸出に占める燃料割合 | [TX.VAL.FUEL.ZS.UN](https://data.worldbank.org/indicator/TX.VAL.FUEL.ZS.UN) | % | 許可対象 |
| TRD.08 | 商品輸入に占める燃料割合 | [TM.VAL.FUEL.ZS.UN](https://data.worldbank.org/indicator/TM.VAL.FUEL.ZS.UN) | % | 保留 |
| TRD.09 | 商品輸出に占める製造品割合 | [TX.VAL.MANF.ZS.UN](https://data.worldbank.org/indicator/TX.VAL.MANF.ZS.UN) | % | 許可対象 |
| URB.01 | 陸地面積当たり人口密度 | [EN.POP.DNST](https://data.worldbank.org/indicator/EN.POP.DNST) | 人/km² | 許可対象 |
| URB.02 | 都市人口増加率 | [SP.URB.GROW](https://data.worldbank.org/indicator/SP.URB.GROW) | % | 許可対象 |
| URB.03 | 最大都市人口の都市人口比 | [EN.URB.LCTY.UR.ZS](https://data.worldbank.org/indicator/EN.URB.LCTY.UR.ZS) | % | 許可対象 |
| IND.09 | 鉄道路線総延長 | [IS.RRS.TOTL.KM](https://data.worldbank.org/indicator/IS.RRS.TOTL.KM) | km | 許可対象 |
| IND.10 | 鉄道旅客輸送人キロ | [IS.RRS.PASG.KM](https://data.worldbank.org/indicator/IS.RRS.PASG.KM) | 百万人km | 許可対象 |
| IND.11 | 鉄道貨物輸送トンキロ | [IS.RRS.GOOD.MT.K6](https://data.worldbank.org/indicator/IS.RRS.GOOD.MT.K6) | 百万tkm | 許可対象 |
| IND.12 | 登録航空会社の出発便数 | [IS.AIR.DPRT](https://data.worldbank.org/indicator/IS.AIR.DPRT) | 便 | 許可対象 |
| SOC.39 | 結核罹患率（人口10万人当たり） | [SH.TBS.INCD](https://data.worldbank.org/indicator/SH.TBS.INCD) | 人/10万人 | 許可対象 |
| SOC.40 | 妊産婦死亡比（出生10万当たり・モデル推計） | [SH.STA.MMRT](https://data.worldbank.org/indicator/SH.STA.MMRT) | 人/10万出生 | 許可対象 |
| SOC.41 | 人口千人当たり看護師・助産師数 | [SH.MED.NUMW.P3](https://data.worldbank.org/indicator/SH.MED.NUMW.P3) | 人/千人 | 許可対象 |
| SOC.42 | 1人当たり経常医療支出 | [SH.XPD.CHEX.PC.CD](https://data.worldbank.org/indicator/SH.XPD.CHEX.PC.CD) | USD/人 | 許可対象 |
| SOC.43 | 経常医療支出に占める国内一般政府支出割合 | [SH.XPD.GHED.CH.ZS](https://data.worldbank.org/indicator/SH.XPD.GHED.CH.ZS) | % | 許可対象 |
| SOC.44 | 15歳以上1人当たり純アルコール消費量（推計） | [SH.ALC.PCAP.LI](https://data.worldbank.org/indicator/SH.ALC.PCAP.LI) | L/人 | 許可対象 |
| SOC.45 | 成人の現在たばこ使用率 | [SH.PRV.SMOK](https://data.worldbank.org/indicator/SH.PRV.SMOK) | % | 許可対象 |
| SOC.46 | 自殺死亡率（人口10万人当たり） | [SH.STA.SUIC.P5](https://data.worldbank.org/indicator/SH.STA.SUIC.P5) | 人/10万人 | 許可対象 |
| SOC.47 | 30～70歳の主要4非感染性疾患による死亡確率 | [SH.DYN.NCOM.ZS](https://data.worldbank.org/indicator/SH.DYN.NCOM.ZS) | % | 許可対象 |
| ENV.07 | 絶滅危惧鳥類種数 | [EN.BIR.THRD.NO](https://data.worldbank.org/indicator/EN.BIR.THRD.NO) | 種 | 保留 |
| ENV.08 | 絶滅危惧哺乳類種数 | [EN.MAM.THRD.NO](https://data.worldbank.org/indicator/EN.MAM.THRD.NO) | 種 | 保留 |
| ENV.09 | 絶滅危惧魚類種数 | [EN.FSH.THRD.NO](https://data.worldbank.org/indicator/EN.FSH.THRD.NO) | 種 | 保留 |
| WAT.11 | 国内再生可能淡水資源総量 | [ER.H2O.INTR.K3](https://data.worldbank.org/indicator/ER.H2O.INTR.K3) | 十億m³ | 許可対象 |
| WAT.12 | 国内淡水資源に対する年間淡水取水割合 | [ER.H2O.FWTL.ZS](https://data.worldbank.org/indicator/ER.H2O.FWTL.ZS) | % | 許可対象 |
| URB.04 | 標高5m未満の陸地面積割合 | [AG.LND.EL5M.ZS](https://data.worldbank.org/indicator/AG.LND.EL5M.ZS) | % | 保留 |
| ENV.10 | WHO指針超過PM2.5曝露人口割合（原典旧基準） | [EN.ATM.PM25.MC.ZS](https://data.worldbank.org/indicator/EN.ATM.PM25.MC.ZS) | % | 保留 |
| RES.07 | 天然資源枯渇費用の対GNI比 | [NY.ADJ.DRES.GN.ZS](https://data.worldbank.org/indicator/NY.ADJ.DRES.GN.ZS) | % | 許可対象 |
| RES.08 | エネルギー資源枯渇費用の対GNI比 | [NY.ADJ.DNGY.GN.ZS](https://data.worldbank.org/indicator/NY.ADJ.DNGY.GN.ZS) | % | 許可対象 |
| RES.09 | 純森林資源枯渇費用の対GNI比 | [NY.ADJ.DFOR.GN.ZS](https://data.worldbank.org/indicator/NY.ADJ.DFOR.GN.ZS) | % | 許可対象 |
| RES.10 | 調整純貯蓄の対GNI比（粒子状物質被害含む） | [NY.ADJ.SVNG.GN.ZS](https://data.worldbank.org/indicator/NY.ADJ.SVNG.GN.ZS) | % | 許可対象 |
| EDU.05 | 初等教育教員数 | [SE.PRM.TCHR](https://data.worldbank.org/indicator/SE.PRM.TCHR) | 人 | 許可対象 |
| EDU.06 | 初等教育教員1人当たり児童数 | [SE.PRM.ENRL.TC.ZS](https://data.worldbank.org/indicator/SE.PRM.ENRL.TC.ZS) | 人/教員 | 許可対象 |
| LAB.09 | 就業者1人当たり実質GDP（2021年PPP） | [SL.GDP.PCAP.EM.KD](https://data.worldbank.org/indicator/SL.GDP.PCAP.EM.KD) | 2021国際ドル/人 | 許可対象 |
| LAB.10 | 脆弱な雇用の就業者割合（ILO推計） | [SL.EMP.VULN.ZS](https://data.worldbank.org/indicator/SL.EMP.VULN.ZS) | % | 許可対象 |

### 検証
- 旧471行のCSV・JSON台帳、UIカタログ行を維持。ID・名称・新旧WDIコードの重複0。意味上の完全な同義性までは保証しない。
- 新規15件（全56指標の合成レコード検証を含む）、拡張回帰180件、expanded 10件、collect 13件、tide 4件、計207件合格。旧天文は依存ライブラリなしのため未実施。
- Chromiumの模擬試験で527項目一覧、451実装項目の合成レコード表示、76未実装表示、前日/7/30日前・前年比較、新規RES.01急増、保存保留の表示、スマホ幅を確認。実機・本番Supabaseには未接続。
- JavaScript・YAML構文確認。外部API実通信はDNS解決失敗のため未確認。欠測値は0に置換しない。利用条件保留分の実保存は禁止。

## 5.1.8 — 人口・労働・教育・科学技術・通信・農林水産・公衆衛生・経済エネルギー

### 導入（現行版）
1. 5.1.6の取得側と5.1.7の点検・増減比較UIを適用済みであることを前提とする。ZIPの階層を保持してmainへアップロードする。メインHTML・アイコン・SQL・学習や日記のデータには手を加えない。別編集があるworld500.js、world500-catalog.js、sw.js等は差分統合する。
2. Actions の world518-extra.yml を新規実行：branch=main、mode=probe、periods=5、source=all。9グループの各項目ログ、対象年、警告、欠測を確認する。緑色は全項目の取得成功を保証しない。
3. 確認後、Settings > Secrets and variables > Actions > Variables で WORLD_518_ENABLED=true を追加。既存変数・Secretは変更しない。
4. 同じワークフローを mode=collect、periods=5、source=all で新規実行。保存保留の3指標は取得試験のみ。週次自動実行は金曜06:43 JST（木曜21:43 UTC）。
5. Portalを再読込し、全471項目の点検・増減比較を確認。日次は前日・7日前・30日前、年次は前年。急増・急減・欠測の表示を5.1.7から引き継ぐ。年次の対象期間は当日値に変換しない。
6. このCHANGELOG.mdをmainの最上位へ置く。統合内容を確認してから旧NEXUS_*_UPDATE.md / .txtを必要に応じ削除する（ZIPをアップロードするだけでは旧ファイルは削除されない）。READMEやIMPLEMENTATION_SPECは削除しない。

### 項目・取得元
- 旧421項目を保持、新規50項目、全471項目、コード実装395項目（保存保留・本番未確認を含む）、未実装76項目。日次対象339・月次年次対象132。
- World Bank WDI 日本全国の年次統計を9取得グループに分割。過去15年間から最大5有効年。WDI公式API仕様：https://datahelpdesk.worldbank.org/knowledgebase/articles/889392
- 利用条件：https://data.worldbank.org/summary-terms-of-use 。47指標は個別ページのCC BY 4.0表示を確認した上で保存許可対象。第三者の追加条件・原典の改訂には引き続き留意。LAB.03、ICT.04、AGR.12は個別利用条件確認まで保存しない。原典の帰属を保存する。
- 研究開発技術者・エネルギー・各種統計は更新遅れや欠測があり得る。総就学率、人口当たり契約数は100を超える場合も有効。意匠は出願に含まれる意匠数で、出願手続件数と区別する。全国の再エネ発電割合は関西日次発電・最終エネルギー再エネ割合と異なる。

| ID | 項目 | 単位 | WDI指標 | 保存 |
|---|---|---|---|---|
| SOC.27 | 日本 人口増加率（年次） | % | [SP.POP.GROW](https://data.worldbank.org/indicator/SP.POP.GROW) | 許可設定後可 |
| SOC.28 | 日本 粗出生率（人口千人当たり）（年次） | 人/千人 | [SP.DYN.CBRT.IN](https://data.worldbank.org/indicator/SP.DYN.CBRT.IN) | 許可設定後可 |
| SOC.29 | 日本 粗死亡率（人口千人当たり）（年次） | 人/千人 | [SP.DYN.CDRT.IN](https://data.worldbank.org/indicator/SP.DYN.CDRT.IN) | 許可設定後可 |
| SOC.30 | 日本 純移民数（入国超過）（年次） | 人 | [SM.POP.NETM](https://data.worldbank.org/indicator/SM.POP.NETM) | 許可設定後可 |
| SOC.31 | 日本 老年従属人口指数（15～64歳人口比）（年次） | % | [SP.POP.DPND.OL](https://data.worldbank.org/indicator/SP.POP.DPND.OL) | 許可設定後可 |
| SOC.32 | 日本 年少従属人口指数（15～64歳人口比）（年次） | % | [SP.POP.DPND.YG](https://data.worldbank.org/indicator/SP.POP.DPND.YG) | 許可設定後可 |
| SOC.33 | 日本 0～14歳人口割合（年次） | % | [SP.POP.0014.TO.ZS](https://data.worldbank.org/indicator/SP.POP.0014.TO.ZS) | 許可設定後可 |
| LAB.01 | 日本 労働力率（15歳以上・ILO推計）（年次） | % | [SL.TLF.CACT.ZS](https://data.worldbank.org/indicator/SL.TLF.CACT.ZS) | 許可設定後可 |
| LAB.02 | 日本 女性労働力率（15歳以上・ILO推計）（年次） | % | [SL.TLF.CACT.FE.ZS](https://data.worldbank.org/indicator/SL.TLF.CACT.FE.ZS) | 許可設定後可 |
| LAB.03 | 日本 男性労働力率（15歳以上・ILO推計）（年次） | % | [SL.TLF.CACT.MA.ZS](https://data.worldbank.org/indicator/SL.TLF.CACT.MA.ZS) | 保留 |
| LAB.04 | 日本 若年失業率（15～24歳・ILO推計）（年次） | % | [SL.UEM.1524.ZS](https://data.worldbank.org/indicator/SL.UEM.1524.ZS) | 許可設定後可 |
| LAB.05 | 日本 農林水産業就業者割合（ILO推計）（年次） | % | [SL.AGR.EMPL.ZS](https://data.worldbank.org/indicator/SL.AGR.EMPL.ZS) | 許可設定後可 |
| LAB.06 | 日本 鉱工業等就業者割合（ILO推計）（年次） | % | [SL.IND.EMPL.ZS](https://data.worldbank.org/indicator/SL.IND.EMPL.ZS) | 許可設定後可 |
| LAB.07 | 日本 サービス業就業者割合（ILO推計）（年次） | % | [SL.SRV.EMPL.ZS](https://data.worldbank.org/indicator/SL.SRV.EMPL.ZS) | 許可設定後可 |
| LAB.08 | 日本 就業率（15歳以上人口比・ILO推計）（年次） | % | [SL.EMP.TOTL.SP.ZS](https://data.worldbank.org/indicator/SL.EMP.TOTL.SP.ZS) | 許可設定後可 |
| EDU.01 | 日本 初等教育総就学率（年次） | % | [SE.PRM.ENRR](https://data.worldbank.org/indicator/SE.PRM.ENRR) | 許可設定後可 |
| EDU.02 | 日本 中等教育総就学率（年次） | % | [SE.SEC.ENRR](https://data.worldbank.org/indicator/SE.SEC.ENRR) | 許可設定後可 |
| EDU.03 | 日本 高等教育総就学率（年次） | % | [SE.TER.ENRR](https://data.worldbank.org/indicator/SE.TER.ENRR) | 許可設定後可 |
| EDU.04 | 日本 政府教育支出の対GDP比（年次） | % | [SE.XPD.TOTL.GD.ZS](https://data.worldbank.org/indicator/SE.XPD.TOTL.GD.ZS) | 許可設定後可 |
| SCI.01 | 日本 人口百万人当たり研究者数（R&D）（年次） | 人/百万人 | [SP.POP.SCIE.RD.P6](https://data.worldbank.org/indicator/SP.POP.SCIE.RD.P6) | 許可設定後可 |
| SCI.02 | 日本 人口百万人当たり研究開発技術者数（年次） | 人/百万人 | [SP.POP.TECH.RD.P6](https://data.worldbank.org/indicator/SP.POP.TECH.RD.P6) | 許可設定後可 |
| SCI.03 | 日本 居住者特許出願件数（年次） | 件 | [IP.PAT.RESD](https://data.worldbank.org/indicator/IP.PAT.RESD) | 許可設定後可 |
| SCI.04 | 日本 非居住者特許出願件数（年次） | 件 | [IP.PAT.NRES](https://data.worldbank.org/indicator/IP.PAT.NRES) | 許可設定後可 |
| SCI.05 | 日本 居住者意匠出願意匠数（年次） | 意匠数 | [IP.IDS.RSCT](https://data.worldbank.org/indicator/IP.IDS.RSCT) | 許可設定後可 |
| SCI.06 | 日本 非居住者意匠出願意匠数（年次） | 意匠数 | [IP.IDS.NRCT](https://data.worldbank.org/indicator/IP.IDS.NRCT) | 許可設定後可 |
| SCI.07 | 日本 科学技術雑誌論文数（年次） | 件 | [IP.JRN.ARTC.SC](https://data.worldbank.org/indicator/IP.JRN.ARTC.SC) | 許可設定後可 |
| ICT.01 | 日本 人口百人当たり携帯電話契約数（年次） | 契約/百人 | [IT.CEL.SETS.P2](https://data.worldbank.org/indicator/IT.CEL.SETS.P2) | 許可設定後可 |
| ICT.02 | 日本 人口百人当たり固定電話契約数（年次） | 契約/百人 | [IT.MLT.MAIN.P2](https://data.worldbank.org/indicator/IT.MLT.MAIN.P2) | 許可設定後可 |
| ICT.03 | 日本 人口百人当たり固定ブロードバンド契約数（年次） | 契約/百人 | [IT.NET.BBND.P2](https://data.worldbank.org/indicator/IT.NET.BBND.P2) | 許可設定後可 |
| ICT.04 | 日本 人口百万人当たり安全なインターネットサーバー数（年次） | 台/百万人 | [IT.NET.SECR.P6](https://data.worldbank.org/indicator/IT.NET.SECR.P6) | 保留 |
| AGR.07 | 日本 食料生産指数（2014～2016年=100）（年次） | 指数 | [AG.PRD.FOOD.XD](https://data.worldbank.org/indicator/AG.PRD.FOOD.XD) | 許可設定後可 |
| AGR.08 | 日本 作物生産指数（2014～2016年=100）（年次） | 指数 | [AG.PRD.CROP.XD](https://data.worldbank.org/indicator/AG.PRD.CROP.XD) | 許可設定後可 |
| AGR.09 | 日本 畜産生産指数（2014～2016年=100）（年次） | 指数 | [AG.PRD.LVSK.XD](https://data.worldbank.org/indicator/AG.PRD.LVSK.XD) | 許可設定後可 |
| AGR.10 | 日本 穀物生産量（年次） | t | [AG.PRD.CREL.MT](https://data.worldbank.org/indicator/AG.PRD.CREL.MT) | 許可設定後可 |
| AGR.11 | 日本 漁獲生産量（養殖を除く）（年次） | t | [ER.FSH.CAPT.MT](https://data.worldbank.org/indicator/ER.FSH.CAPT.MT) | 許可設定後可 |
| AGR.12 | 日本 養殖生産量（年次） | t | [ER.FSH.AQUA.MT](https://data.worldbank.org/indicator/ER.FSH.AQUA.MT) | 保留 |
| AGR.13 | 日本 穀物収穫面積（年次） | ha | [AG.LND.CREL.HA](https://data.worldbank.org/indicator/AG.LND.CREL.HA) | 許可設定後可 |
| AGR.14 | 日本 永年作物栽培地の国土面積割合（年次） | % | [AG.LND.CROP.ZS](https://data.worldbank.org/indicator/AG.LND.CROP.ZS) | 許可設定後可 |
| AGR.15 | 日本 肥料消費量の国内肥料生産量比（年次） | % | [AG.CON.FERT.PT.ZS](https://data.worldbank.org/indicator/AG.CON.FERT.PT.ZS) | 許可設定後可 |
| SOC.34 | 日本 新生児死亡率（出生千人当たり）（年次） | 人/千出生 | [SH.DYN.NMRT](https://data.worldbank.org/indicator/SH.DYN.NMRT) | 許可設定後可 |
| SOC.35 | 日本 乳児死亡率（出生千人当たり）（年次） | 人/千出生 | [SP.DYN.IMRT.IN](https://data.worldbank.org/indicator/SP.DYN.IMRT.IN) | 許可設定後可 |
| SOC.36 | 日本 DPT予防接種率（12～23か月児）（年次） | % | [SH.IMM.IDPT](https://data.worldbank.org/indicator/SH.IMM.IDPT) | 許可設定後可 |
| SOC.37 | 日本 麻疹予防接種率（12～23か月児）（年次） | % | [SH.IMM.MEAS](https://data.worldbank.org/indicator/SH.IMM.MEAS) | 許可設定後可 |
| SOC.38 | 日本 経常医療支出に占める自己負担割合（年次） | % | [SH.XPD.OOPC.CH.ZS](https://data.worldbank.org/indicator/SH.XPD.OOPC.CH.ZS) | 許可設定後可 |
| PWR.34 | 日本 再エネ発電電力量割合（水力を含む・全国）（年次） | % | [EG.ELC.RNEW.ZS](https://data.worldbank.org/indicator/EG.ELC.RNEW.ZS) | 許可設定後可 |
| PWR.35 | 日本 人口1人当たりエネルギー使用量（石油換算）（年次） | kg石油換算/人 | [EG.USE.PCAP.KG.OE](https://data.worldbank.org/indicator/EG.USE.PCAP.KG.OE) | 許可設定後可 |
| FIN.37 | 日本 名目GDP総額（米ドル）（年次） | USD | [NY.GDP.MKTP.CD](https://data.worldbank.org/indicator/NY.GDP.MKTP.CD) | 許可設定後可 |
| FIN.38 | 日本 中央政府債務の対GDP比（年次） | % | [GC.DOD.TOTL.GD.ZS](https://data.worldbank.org/indicator/GC.DOD.TOTL.GD.ZS) | 許可設定後可 |
| FIN.39 | 日本 外貨準備等総額（金を含む）（年次） | USD | [FI.RES.TOTL.CD](https://data.worldbank.org/indicator/FI.RES.TOTL.CD) | 許可設定後可 |
| FIN.40 | 日本 家計・対家計民間非営利団体の最終消費支出対GDP比（年次） | % | [NE.CON.PRVT.ZS](https://data.worldbank.org/indicator/NE.CON.PRVT.ZS) | 許可設定後可 |

### 検証と制限事項
- 旧421行のJSON・CSV内容は同一。全471 ID・名称の完全重複0件、新規50 WDI変数の重複0件、旧ルート変数との一致0件。科学的な同義性を完全に保証するものではない。
- 新規単体試験18件合格。拡張取得テスト165件（新規18件を含む）＋collect 13件＋expanded 10件＋tide 4件、計192件合格。旧天文依存試験は今回実行していない。
- ブラウザ模擬試験：471項目登録、395実装項目への合成レコード表示、未実装76項目の表示、比較・欠測・検索・31日点検・モバイルDOMを確認。実DBで全項目取得できていることを示すものではない。
- JavaScript構文、YAML構文、旧台帳の維持、ZIP整合性確認。WDI本番APIへの通信試行はローカルDNS解決失敗により未確認。GitHub実行・Supabase保存・実端末表示は要確認。旧5.1.7比較機能は保持。
- 旧バージョンの個別更新文書は入手できた5.0.3～5.1.7の15件を下部に原文収録（5.0.2以前の独立更新文書は未収録）。個別の修正ZIPの履歴は各当時の文書の記載範囲による。以後、個別UPDATEファイルは配布しない。

---

## 過去の更新履歴（原文アーカイブ）

---

<!-- 原文: NEXUS_517_UPDATE.md -->

# NEXUS 5.1.7 — 全項目点検・増減比較

5.1.6配布版に対する画面専用差分。観測カタログ、取得コード、DBスキーマ、学習・日記データ、HTML、アイコンを変更しない。421項目（うちコード実装345、未実装76）を維持。日次対象339、期間統計82。

## 導入
1. 5.1.6までのファイルを配置済みであることを確認する。
2. ZIP内 `world500.js` と `sw.js` を GitHub の最上位（main）に上書きする。サービスワーカーを別途変更している場合は `CACHE` の版番号のみ 5.1.7 に統合する。`world500.js` に別編集がある場合も差分統合する。メインHTML等は上書き不要。
3. GitHub Pages更新後にPortalを再読み込みし、「世界観測」/「全421項目 点検・増減比較」を開く。全分類を展開、検索、保存値あり/なし、未実装、急変ありで絞り込める。比較日は選択日から計算する。
4. 「直近30日＋選択日の保存状況を点検」は日次対象についてDB保存行の日数と最新日を検索する（31暦日、上限30,000行、値の品質は未検証）。超過/エラーは表示し、部分結果で全件と断定しない。月次・年次は別の最新期間表示。

## 比較仕様
- 日次: 選択日と前日、7日前、30日前の厳密な日付。同一項目・提供元・地点・データ種別・単位・モデル・計算式等を一致させ、保存済みの最新取得記録で比較。予報と観測を混在させない。欠測を近い別日で補わない。
- 月次: 最新保存期間と前月・前年同月。年次: 最新保存対象年と前年。対象期間が選択日までに終了した保存値を使用し、改訂前の当時公表値を再現するものではない。
- 数値差 = 現在値 − 基準値。正の基準かつ非負値の比率尺度では増減率も表示。割合はポイント差、気温は温度差。循環角は最短角度差（色分けなし）、時刻・分類・文字・該当なし・不完全集計は比較不可。比較不可・保存値なしは `-`。
- 赤太字↑・青太字↓: 急変の暫定的なUIルール。原則基準値の絶対値に対して10%以上、℃/K 3、割合10ポイント（金利・利回り0.25ポイント）、hPa 5、非循環角15度、Kp 2以上。一般ルールで基準値0は急変判定外。科学的な警報や異常判定ではない。通常差は矢印と差のみ表示。
- 3基準日の取得は個別に失敗を扱い、現在値の表示を止めない。新規DB書き込みは一切なし。実保存されていない過去値は復元できない。

## 5.1.6の未実施の場合の一貫手順
Actions `world516-extra.yml`: Branch main / mode probe / periods 5 / source all。成功後に Settings > Secrets and variables > Actions > Variables に `WORLD_516_ENABLED=true` を登録し、Run workflowから mode collect / periods 5 / source all を新規実行。50項目のうち保存許可44、6はprobeのみ。5.1.7自体に新しいworkflowやSQLはない。

## ローカル検証
- 421 IDの台帳とカタログ一致、重複IDなし、台帳に記載された77取得元のUI登録を照合。
- Playwright/Chromiumによる模擬DBの試験: 421項目、全345実装項目の模擬保存値、76未実装表示、1/7/30日差、最新改訂、単位・データ種別・地点の分離、欠測・0・角度・負値・分類・暫定値、月次・年次、検索/絞り込み/全展開、31日間点検、1基準日HTTP失敗時の表示継続、モバイル幅のDOM表示。既存5.1.6ブラウザ模擬試験も合格。
- JavaScript構文チェック。実際のSupabase、GitHub Pages、端末での動作は未確認。試験で使った数値は架空で実測ではない。

---

<!-- 原文: NEXUS_516_UPDATE.md -->

# NEXUS 5.1.6 水道・衛生・エネルギー・産業・環境統計拡張

## 導入
- 5.1.5適用済み環境への差分（11ファイル）。SQL・メインHTML・アイコンは変更しない。観測JS・SWを別途編集済みなら差分統合する。
- GitHubへ階層を保持してアップロードする。初回は world516-extra.yml を main / probe / periods=5 / source=all で実行。
- 全6グループのログで項目別件数、対象年、欠測・警告を確認。保存を許可する場合のみ WORLD_516_ENABLED=true として collect を実行。
- 自動実行は木曜06:37 JST（UTC水曜21:37）週1回。6グループを最大2並列。WDI年次データのみ。
- 直近15年の範囲から最大5有効年を取得。公表日不明・改訂あり。当日値に転記しない。
- WDI公開ページのCC BY 4.0表示と追加条項に従い原典帰属を保存。6項目は原典利用条件追加確認までprobeのみ。
- 外部API実通信・実DB保存・端末実表示は未確認。ローカルでDNS解決ができなかった。

## 台帳
旧371行のJSON・CSV・画面カタログの内容は一致。新規50 ID・名称・WDI指標コードは重複なし。旧台帳の変数コードとの完全一致なし。科学的な意味上の完全な重複排除を保証するものではない。
総421、取得・計算コード345、従来未実装76。実装数には保存保留を含む。期間統計82、日次対象339。

| ID | 項目 | 単位 | WDIコード | 保存 |
|---|---|---|---|---|
| WAT.01 | 日本 基礎的飲料水サービス利用人口割合（年次） | % | [SH.H2O.BASW.ZS](https://data.worldbank.org/indicator/SH.H2O.BASW.ZS) | 有効化後可 |
| WAT.02 | 日本 安全に管理された飲料水サービス利用人口割合（年次） | % | [SH.H2O.SMDW.ZS](https://data.worldbank.org/indicator/SH.H2O.SMDW.ZS) | 有効化後可 |
| WAT.03 | 日本 基礎的衛生設備サービス利用人口割合（年次） | % | [SH.STA.BASS.ZS](https://data.worldbank.org/indicator/SH.STA.BASS.ZS) | 有効化後可 |
| WAT.04 | 日本 安全に管理された衛生設備サービス利用人口割合（年次） | % | [SH.STA.SMSS.ZS](https://data.worldbank.org/indicator/SH.STA.SMSS.ZS) | 有効化後可 |
| WAT.05 | 日本 農業用淡水取水割合（年次） | % | [ER.H2O.FWAG.ZS](https://data.worldbank.org/indicator/ER.H2O.FWAG.ZS) | 有効化後可 |
| WAT.06 | 日本 生活用淡水取水割合（年次） | % | [ER.H2O.FWDM.ZS](https://data.worldbank.org/indicator/ER.H2O.FWDM.ZS) | 有効化後可 |
| WAT.07 | 日本 工業用淡水取水割合（年次） | % | [ER.H2O.FWIN.ZS](https://data.worldbank.org/indicator/ER.H2O.FWIN.ZS) | 有効化後可 |
| WAT.08 | 日本 水ストレス（利用可能淡水資源に対する取水）（年次） | % | [ER.H2O.FWST.ZS](https://data.worldbank.org/indicator/ER.H2O.FWST.ZS) | 有効化後可 |
| WAT.09 | 日本 淡水取水量当たり実質GDP（2015年米ドル）（年次） | 2015 USD/m³ | [ER.GDP.FWTL.M3.KD](https://data.worldbank.org/indicator/ER.GDP.FWTL.M3.KD) | 有効化後可 |
| WAT.10 | 日本 人口1人当たり国内再生可能淡水資源量（年次） | m³/人 | [ER.H2O.INTR.PC](https://data.worldbank.org/indicator/ER.H2O.INTR.PC) | 有効化後可 |
| PWR.22 | 日本 電力アクセス人口割合（年次） | % | [EG.ELC.ACCS.ZS](https://data.worldbank.org/indicator/EG.ELC.ACCS.ZS) | 有効化後可 |
| PWR.23 | 日本 石炭火力発電電力量割合（年次） | % | [EG.ELC.COAL.ZS](https://data.worldbank.org/indicator/EG.ELC.COAL.ZS) | 有効化後可 |
| PWR.24 | 日本 天然ガス火力発電電力量割合（年次） | % | [EG.ELC.NGAS.ZS](https://data.worldbank.org/indicator/EG.ELC.NGAS.ZS) | 有効化後可 |
| PWR.25 | 日本 原子力発電電力量割合（年次） | % | [EG.ELC.NUCL.ZS](https://data.worldbank.org/indicator/EG.ELC.NUCL.ZS) | 有効化後可 |
| PWR.26 | 日本 水力発電電力量割合（年次） | % | [EG.ELC.HYRO.ZS](https://data.worldbank.org/indicator/EG.ELC.HYRO.ZS) | 有効化後可 |
| PWR.27 | 日本 水力を除く再エネ発電電力量割合（年次） | % | [EG.ELC.RNWX.ZS](https://data.worldbank.org/indicator/EG.ELC.RNWX.ZS) | 有効化後可 |
| PWR.28 | 日本 送配電損失率（発電電力量比）（年次） | % | [EG.ELC.LOSS.ZS](https://data.worldbank.org/indicator/EG.ELC.LOSS.ZS) | 有効化後可 |
| PWR.29 | 日本 人口1人当たり電力消費量（年次） | kWh/人 | [EG.USE.ELEC.KH.PC](https://data.worldbank.org/indicator/EG.USE.ELEC.KH.PC) | 有効化後可 |
| PWR.30 | 日本 一次エネルギー原単位（2021年PPP GDP）（年次） | MJ/2021 PPP USD | [EG.EGY.PRIM.PP.KD](https://data.worldbank.org/indicator/EG.EGY.PRIM.PP.KD) | 保留 |
| PWR.31 | 日本 化石燃料エネルギー消費割合（年次） | % | [EG.USE.COMM.FO.ZS](https://data.worldbank.org/indicator/EG.USE.COMM.FO.ZS) | 有効化後可 |
| PWR.32 | 日本 エネルギー純輸入依存率（年次） | % | [EG.IMP.CONS.ZS](https://data.worldbank.org/indicator/EG.IMP.CONS.ZS) | 有効化後可 |
| PWR.33 | 日本 クリーンな調理用燃料・技術へのアクセス人口割合（年次） | % | [EG.CFT.ACCS.ZS](https://data.worldbank.org/indicator/EG.CFT.ACCS.ZS) | 保留 |
| FIN.27 | 日本 実質GDP成長率（年次） | % | [NY.GDP.MKTP.KD.ZG](https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG) | 有効化後可 |
| FIN.28 | 日本 消費者物価上昇率（年次） | % | [FP.CPI.TOTL.ZG](https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG) | 有効化後可 |
| FIN.29 | 日本 GDPデフレーター上昇率（年次） | % | [NY.GDP.DEFL.KD.ZG](https://data.worldbank.org/indicator/NY.GDP.DEFL.KD.ZG) | 有効化後可 |
| FIN.30 | 日本 総固定資本形成の対GDP比（年次） | % | [NE.GDI.FTOT.ZS](https://data.worldbank.org/indicator/NE.GDI.FTOT.ZS) | 有効化後可 |
| FIN.31 | 日本 国内総貯蓄の対GDP比（年次） | % | [NY.GDS.TOTL.ZS](https://data.worldbank.org/indicator/NY.GDS.TOTL.ZS) | 有効化後可 |
| FIN.32 | 日本 財・サービス輸出の対GDP比（年次） | % | [NE.EXP.GNFS.ZS](https://data.worldbank.org/indicator/NE.EXP.GNFS.ZS) | 有効化後可 |
| FIN.33 | 日本 財・サービス輸入の対GDP比（年次） | % | [NE.IMP.GNFS.ZS](https://data.worldbank.org/indicator/NE.IMP.GNFS.ZS) | 有効化後可 |
| FIN.34 | 日本 経常収支の対GDP比（年次） | % | [BN.CAB.XOKA.GD.ZS](https://data.worldbank.org/indicator/BN.CAB.XOKA.GD.ZS) | 有効化後可 |
| FIN.35 | 日本 対内直接投資純流入の対GDP比（年次） | % | [BX.KLT.DINV.WD.GD.ZS](https://data.worldbank.org/indicator/BX.KLT.DINV.WD.GD.ZS) | 有効化後可 |
| FIN.36 | 日本 研究開発支出の対GDP比（年次） | % | [GB.XPD.RSDV.GD.ZS](https://data.worldbank.org/indicator/GB.XPD.RSDV.GD.ZS) | 有効化後可 |
| IND.01 | 日本 製造業付加価値の対GDP比（年次） | % | [NV.IND.MANF.ZS](https://data.worldbank.org/indicator/NV.IND.MANF.ZS) | 有効化後可 |
| IND.02 | 日本 鉱工業・建設業等付加価値の対GDP比（年次） | % | [NV.IND.TOTL.ZS](https://data.worldbank.org/indicator/NV.IND.TOTL.ZS) | 有効化後可 |
| IND.03 | 日本 サービス業付加価値の対GDP比（年次） | % | [NV.SRV.TOTL.ZS](https://data.worldbank.org/indicator/NV.SRV.TOTL.ZS) | 有効化後可 |
| IND.04 | 日本 農林水産業付加価値の対GDP比（年次） | % | [NV.AGR.TOTL.ZS](https://data.worldbank.org/indicator/NV.AGR.TOTL.ZS) | 有効化後可 |
| IND.05 | 日本 製造品輸出に占めるハイテク製品割合（年次） | % | [TX.VAL.TECH.MF.ZS](https://data.worldbank.org/indicator/TX.VAL.TECH.MF.ZS) | 有効化後可 |
| IND.06 | 日本 登録航空会社の航空旅客輸送人数（年次） | 人 | [IS.AIR.PSGR](https://data.worldbank.org/indicator/IS.AIR.PSGR) | 有効化後可 |
| IND.07 | 日本 登録航空会社の航空貨物輸送量（年次） | 百万t·km | [IS.AIR.GOOD.MT.K1](https://data.worldbank.org/indicator/IS.AIR.GOOD.MT.K1) | 有効化後可 |
| IND.08 | 日本 港湾コンテナ取扱量（年次） | TEU | [IS.SHP.GOOD.TU](https://data.worldbank.org/indicator/IS.SHP.GOOD.TU) | 有効化後可 |
| ENV.01 | 日本 人口加重PM2.5年平均曝露濃度（年次） | μg/m³ | [EN.ATM.PM25.MC.M3](https://data.worldbank.org/indicator/EN.ATM.PM25.MC.M3) | 保留 |
| ENV.02 | 日本 陸域保護地域割合（年次） | % | [ER.LND.PTLD.ZS](https://data.worldbank.org/indicator/ER.LND.PTLD.ZS) | 保留 |
| ENV.03 | 日本 領海に占める海洋保護地域割合（年次） | % | [ER.MRN.PTMR.ZS](https://data.worldbank.org/indicator/ER.MRN.PTMR.ZS) | 保留 |
| ENV.04 | 日本 人口1人当たりCO₂排出量（土地利用・林業除外）（年次） | t CO₂e/人 | [EN.GHG.CO2.PC.CE.AR5](https://data.worldbank.org/indicator/EN.GHG.CO2.PC.CE.AR5) | 有効化後可 |
| ENV.05 | 日本 CH₄排出量（土地利用・林業除外）（年次） | Mt CO₂e | [EN.GHG.CH4.MT.CE.AR5](https://data.worldbank.org/indicator/EN.GHG.CH4.MT.CE.AR5) | 保留 |
| ENV.06 | 日本 N₂O排出量（土地利用・林業除外）（年次） | Mt CO₂e | [EN.GHG.N2O.MT.CE.AR5](https://data.worldbank.org/indicator/EN.GHG.N2O.MT.CE.AR5) | 有効化後可 |
| SOC.23 | 日本 人口千人当たり医師数（年次） | 人/千人 | [SH.MED.PHYS.ZS](https://data.worldbank.org/indicator/SH.MED.PHYS.ZS) | 有効化後可 |
| SOC.24 | 日本 人口千人当たり病床数（年次） | 床/千人 | [SH.MED.BEDS.ZS](https://data.worldbank.org/indicator/SH.MED.BEDS.ZS) | 有効化後可 |
| SOC.25 | 日本 経常医療支出の対GDP比（年次） | % | [SH.XPD.CHEX.GD.ZS](https://data.worldbank.org/indicator/SH.XPD.CHEX.GD.ZS) | 有効化後可 |
| SOC.26 | 日本 インターネット利用人口割合（年次） | % | [IT.NET.USER.ZS](https://data.worldbank.org/indicator/IT.NET.USER.ZS) | 有効化後可 |

## 検証
- 新規15件を含むextra系回帰147件、collect 13件、expanded 10件、tide 4件、計174件合格。
- Chromium模擬DBで日次101＋期間統計74項目を表示。日次0件でも期間統計表示を維持。
- JSON/CSV/JSカタログ照合、Python/JS/YAML構文検証。
- 旧天文ライブラリ依存試験は未実行（astronomy未導入）。旧実行済み環境のファイルを維持。
- 年次統計の有効年や欠測は提供元次第。6項目の保存停止は他項目の保存を妨げない。

## 出典・条件
- https://data.worldbank.org/summary-terms-of-use
- https://datahelpdesk.worldbank.org/knowledgebase/articles/889392
- 指標の原典と個別条件は上記WDIリンクおよびコード・管理台帳を参照。

---

<!-- 原文: NEXUS_515_UPDATE.md -->

# NEXUS 5.1.5 — 温室効果ガス・太平洋海面水温・人口・農業統計

## 更新範囲
5.1.4の配布版を基準とした差分。旧339項目の台帳JSONは全行一致、追加32項目（計371、取得コードあり295、旧未実装76）。実通信・保存済み件数ではない。新規32項目のうち30項目が保存許可対象、2項目は利用条件確認までprobeのみ。

- GHG.01–04: 全球海洋境界層のCO₂、CH₄、N₂O、SF₆の月平均乾燥空気モル分率。GHG.05–08: 同じ各ガスの季節変動除去後の年増加量。NOAA GML公表値と不確かさを保存。
- SEA.29–36: NOAA CPC OISST v2.1のNiño 1+2、3、4、3.4それぞれ月平均SSTと1991–2020基準の月偏差。大阪湾の海温や公式エルニーニョ判定とは別。
- SOC.16–22、FIN.26: 日本総人口、高齢化率、合計特殊出生率、出生時平均余命、都市人口割合（国内定義）、5歳未満死亡率、ILOモデル失業率、1人当たり名目GDP（米ドル）。WDI年次統計。
- AGR.01–06、RIV.16、PWR.21: 日本森林面積割合、農用地面積割合、耕地面積割合、穀物単収、灌漑農地割合、耕地面積当たり肥料消費、全国淡水取水量、最終エネルギー消費の再エネ割合。WDI年次統計。淀川の実測値、関西の電源構成とは異なる。

## 導入
ZIP内の相対パスのとおり main にアップロード。ルートのworld500.js、world500-catalog.js、world500_catalog.json、world502_ledger.csv/json、sw.jsを上書き。world_backendのextra515.py、test_extra515.py、test_browser515.pyと.github/workflows/world515-extra.ymlを追加。メインHTML、アイコン、既存取得コードは変更しない。並行編集済みの観測JS・SWには差分統合が必要。SQL変更なし。

1. Actions → world515-extra.yml → Run workflow → main / probe / periods 12 / all。今回はdaysではなくperiods。月次は最大12件（指定上限24）、年次は最大5有効年。WDIは直近12年の範囲。11取得元のログを確認する。緑色でも部分欠測を含み得る。
2. 問題なければ Actions variables の WORLD_515_ENABLED=true を追加し、main / collect / periods 12 / all。既存のSupabase変数・secretを再利用。定期実行は日本時間火曜6:25（cron UTC月曜21:25）。
3. SOC.21とPWR.21は個別ライセンス表示を確認しきれなかったためprobe専用。公開DBへの保存はコードで禁止している。個別許諾確認後の改修が必要。

## 期間統計の扱い
対象期間の終了日をlocal_dateの検索キーにし、valid_from/toに原典対象期間のUTC暦日境界を記録する。値は当日値に転記しない。世界観測画面と日記画面に月次・年次統計の独立欄を追加し、選択日以前に終了した期間の最新保存値を12年程度の検索範囲から表示する。原典の発表時刻は不明、表示は現在の改訂値であり過去日時点の公表履歴ではない。日次集計・日記JSON・CSVから除外。日次対象の分母339は維持。期間グラフは終了日を点として扱う。

## 原典
- https://gml.noaa.gov/ccgg/trends/gl_data.html — NOAA GML、各ガスのデータ原典と出典表記。
- https://www.cpc.ncep.noaa.gov/data/indices/index.shtml — NOAA CPC、月次OISST v2.1の4海域。
- https://datahelpdesk.worldbank.org/knowledgebase/articles/889392 — WDI API。
- https://www.worldbank.org/ext/en/legal/terms-conditions/datasets — WDI利用条件（原データ提供者を併記、第三者条件は個別確認）。各指標ページは台帳・レコード参照。

## 検証・制限
新規単体17件、旧拡張含む159件の回帰試験合格（旧天文依存テストはライブラリ不足のため除外）。Chromium模擬DBで日次101・期間30項目の表示と分母分離、日記表示を確認。JS/Python/YAML構文と台帳・ZIP整合性確認。既存339行の台帳保持、全371のID/名称完全重複0、新規取得元・変数・集計定義の完全重複0。物理量・地域・期間の意味を照合したが、科学的同義性の全件完全証明ではない。外部へのローカル実通信はDNS制限により不可。本番取得・保存は未検証。WDIが未公表・欠測の場合は値を補わない。河川ローカル観測など旧未実装76項目は継続課題。

---

<!-- 原文: NEXUS_514_UPDATE.md -->

# NEXUS 5.1.4 — 大気化学・風力・高層気象・水循環

## 更新内容
5.1.3の台帳単位修正と海象単位修正をベースとする差分。既存309項目を保持し、新規30項目を追加（合計339、取得・計算コードあり263、未実装76）。本番取得・保存済みの件数ではない。

- AIR.16–23: PM2.5、PM10、NO2、SO2、CO、O3、AODの日最大（時別モデル値）、PM2.5/PM10の日平均濃度比。
- WND.01–06: 地上80/120/180mの日平均風速と標準密度1.225kg/m³の理論風力密度。発電実績・設備容量・発電量ではない。
- UP.38–45: 925/300hPa相対湿度、925hPa高度、700/500hPa風向円平均、925hPa温位、700–500/850–700hPa気温減率。
- WX.49–52: 大規模系降雨、対流性降雨、日内最大3/6時間降水量。
- SOIL.13–16: 0–81cm厚さ加重水分、0–1cm水分日較差、6/18cm地温日較差。

## 導入
ZIPの相対パスどおり、GitHub main に配置する。ルートのworld500.js・world500-catalog.js・world500_catalog.json・world502_ledger.csv/json・sw.jsを更新する。world_backendには新規extra514.py・test_extra514.py・test_browser514.py、.github/workflowsにはworld514-extra.ymlを追加。メインHTMLとアイコンは含めないため、ページタイトルの版番号は5.1.3のままでも観測機能は利用できる。並行変更があるJS・sw.jsは差分統合が必要。

1. Actions → world514-extra.yml → Run workflow → main / probe / days 7 / all。実際の対象は当日を含む最大3日間。降水積算の入力のみ翌日0時まで必要なので1日多く要求。
2. ログの `missing date/metric` を確認。単位不明、欠測、列不正は関連項目を保存しない。他の有効項目は取得継続。全欠測なら失敗、部分欠測なら警告とpartial（collect時）。緑色でも全項目取得とは限らない。
3. 問題なければ repository variable `WORLD_514_ENABLED=true` を追加し、main / collect / days 7 / all。既存のSupabase URL/secretを利用。SQL変更不要。

## 検証と制限
- 新規単体試験14件。新規込み拡張試験115件、collect 13件、expanded 10件、tide 4件、計142件合格。旧天文ライブラリ依存試験は未実行。
- Chromium模擬DBで101項目を観測画面・日記へ表示、339カタログ維持。JS・YAML構文チェック済み。
- 既存309行のJSON台帳は単位修正版と完全一致。新規ID・名称・変数/集計記述/単位の完全一致重複なし。意味上は日平均と日最大、高度・深さ、計算目的を区別。全既存項目の科学的同義性を完全に証明したものではない。
- 公式仕様: https://open-meteo.com/en/docs/air-quality-api 、 https://open-meteo.com/en/docs/dwd-api 。CAMS GlobalおよびICON Globalの予報値。API実通信とSupabase実保存は未検証。非商用利用前提。供給されない指標は欠測。河川実測など既存の未実装76項目は残る。

---

<!-- 原文: NEXUS_513_UPDATE.md -->

# NEXUS Ver.5.1.3 — 太陽放射・海象・大気熱力学

5.1.2配布版に対する差分。既存283項目・台帳全行を保持し、新規26項目（SOL.01–06、UP.34–37、WX.41–48、SEA.21–28）を追加。309項目中233項目に取得・計算コードあり（75.4%）。元の263項目は187項目実装、未実装76項目。実装率は本番保存・運用率とは別。

| source_id | 対象 | 件数 |
|---|---|---:|
| om_solar513 | 直達法線・30°南向き傾斜面・大気上端日射の日積算、散乱割合、最大日射 | 6 |
| om_thermo513 | 700/500hPa温位、850/700hPa水蒸気混合比、湿球温度平均・最大 | 6 |
| om_wave513 | 有義波高最大、風浪波高平均・最大、風浪平均周期、全波平均周期最大、風浪・うねりピーク周期、うねり波高最大 | 8 |
| om_balance513 | 氷点下サンプル数、暖房・冷房度日、P−ET0、高湿度サンプル数、露点最大 | 6 |

## 定義と取得条件
- Open-Meteo Forecast API（ICON Global）と Marine API（best match）。公式仕様 https://open-meteo.com/en/docs/dwd-api および https://open-meteo.com/en/docs/marine-weather-api 。個人・非商用APIを前提。帰属表示を保存。データ利用条件 https://open-meteo.com/en/terms 。
- すべてモデル予報。塚本周辺と大阪湾代表海上モデル格子の値であり、実測や個々の施設の発電量・航海用の値ではない。
- 日射・降水・ET0は前1時間値なので、JST 01時〜翌0時の24個を集計。傾斜面は南向き30°固定。散乱割合は全天日射が0の場合、または散乱が全天を超える場合は欠測とする。日射量の単位はkWh/m²。
- 温位は乾燥空気のポアソン式、水蒸気混合比は水面基準の飽和水蒸気圧近似を使用。地表より下の気圧面は除外。氷点下・高湿度時間数は毎正時サンプル数からの近似。暖房基準18℃、冷房基準24℃。気候水収支は降水量−基準蒸発散量で実流出量ではない。
- 時刻、座標、単位、数値範囲、全24サンプルを確認。欠測はゼロに置換しない。3日分を上限とし、最大78レコード/回。モデル格子により波浪の一部変数が提供されない場合は、欠測のままエラーログに記録する。

## 導入
1. ZIPのファイルを対応フォルダに配置。SQL変更なし。既存の取得コードやアイコンは含めない。別チャットで編集した同名画面ファイルがある場合は統合してから上書きする。
2. Actions > World Log solar, marine and thermodynamics 5.1.3 > Run workflow > main / probe / 7 / all。予報期間は最大3日。4ソースのvalidated recordsおよびmissing metricsを確認する。
3. 成功後にSettings > Actions variables > WORLD_513_ENABLED=true。collectで実行。毎日18:45 JST頃の定期収集（Actions遅延あり）。

## 検証
新規11件、extra系全97件、expanded10件、collect13件、潮位4件（計124件）合格。Chromium模擬画面71項目・日記連携成功。旧283台帳行の全内容一致、JS/YAML構文チェック、ZIP整合性確認。天文ライブラリ依存の旧天文試験は未実行。外部API実通信、本番保存、実端末表示、定期運用未検証。海洋波浪変数の実際の提供状況はprobeで確認する。既存の未実装76項目（河川、株価、社会等）は今回未着手。

---

<!-- 原文: NEXUS_512_UPDATE.md -->

# NEXUS Ver.5.1.2 — 土壌・地表環境・大気物理

5.1.1の配布版に対する差分。元の263 IDを削除せず、20の新規IDを追加し、既存UP.22に取得・計算経路を追加。元の263項目のうち187にコードあり（残76）、拡張後283項目中207にコードあり（73.1%）。実保存・実運用数ではない。

| source_id | 対象 | 件数 |
|---|---|---:|
| om_soil512 | SOIL.01–12：深さ別地温、土壌水分、地表最低・最高、0–27cm層厚加重平均 | 12 |
| om_surface512 | WX.36–40：VPD平均・最大、蒸発散、ET0、降水時間数 | 5 |
| om_shear512 | UP.31–33：850–500hPa風シア、気温減率、925–850hPa風シア | 3 |
| om_vorticity512 | UP.22：500hPa相対渦度、周囲4格子中心差分 | 1（既存項目） |

## 定義・品質
- Open-Meteo Forecast API / DWD ICON Global。https://open-meteo.com/en/docs および https://open-meteo.com/en/docs/dwd-api を参照。CC BY 4.0データ・非商用APIの範囲で利用する。個人非商用の前提。地点は塚本周辺の公開代表座標、居住地点ではない。
- 本日から最大3日間の予報を取得。発表済みモデル初期時刻がAPIにないときは空欄。実測値や過去日再解析として保存しない。
- 時刻・座標・単位・列・数値範囲・24サンプルの完全性を検証。蒸発散等は前1時間積算値のため翌日00時まで取得。欠測時はその指標を保存せずログへ出力。地中値は都市の実測や個々の土壌条件ではない。
- 風シアは風向からu,vへ変換し、同時刻のベクトル差を計算して平均。地表より下の気圧面を除外。気温減率は高度差を用いる。
- 渦度は相対渦度の球面差分による近似。実際の返却格子座標を使用。東西南北格子が重複したり形状が不適切な場合は拒否。絶対渦度ではない。近傍4格子の日平均で、点での直接観測ではない。
- 未来日も予報として表示。保存許可後は毎日18:35 JST頃に更新（Actions遅延あり）。1回最大63レコード、予報の改訂履歴や既存収集分も含む実容量は別途監視する。

## 導入手順
1. ZIP内のルートファイル、world_backend、.github/workflowsを対応フォルダに配置。既存の取得コード・SQLは上書きしない。既存テスト5本の固定項目数条件を拡張した。同じ画面ファイルを他チャットで更新した場合は差分を統合してから配置する。アイコン画像は含めない。
2. Actions > World Log soil and atmospheric physics 5.1.2 > Run workflow > main / probe / 7 / all。days=7でも予報期間は最大3日。4取得元でvalidated recordsとmissing metricsを確認。
3. 成功後、Settings > Actions variables > WORLD_512_ENABLED=trueを設定しcollect。同じworkflowで実行。SQL変更なし。

## テスト
新規10件を含むextra系86件・expanded10件・collect13件・潮位4件、合計113件合格。Chromium模擬表示45項目・日記連携合格。全旧263 ID保持、262台帳行不変（UP.22のみ更新）、全283 IDの一致確認。JavaScriptとYAML構文確認。天文テストはastronomy-engineがローカル環境にないため未実行。外部APIの実通信、GitHubの実行、Supabase書込、定期実行、実データ画面は未確認。河川実測、株価、社会統計など元の未実装76項目は引き続き開発対象。旧 build_catalog.py は過去の初期生成用であり実行しないこと。

---

<!-- 原文: NEXUS_511_UPDATE.md -->

# NEXUS Ver.5.1.1 — 行政RSS・流星群暦

5.1.0のローカル配布版を基に3項目追加。全263項目のうち186項目に取得・計算コードあり（70.7%、残77項目）。これは実保存・稼働の件数ではない。

| source_id | 項目 | 内容 |
|---|---|---|
| meteor_calendar511 | AST.30 | 国立天文台の一般的な主要11流星群の活動期間と極大日目安。年をまたぐ期間にも対応。日次・将来7日、年別予報や実測ではない。 |
| osaka_press511 | SOC.12 | 大阪市報道発表RSSの掲載件数・リンク。大阪市RSSはCC BY。全行政発表の完全な件数ではない。 |
| suita_news511 | SOC.13 | 吹田市公式新着RSSの掲載件数・リンクのみ。報道発表だけの件数ではない。本文・見出しの転載なし。 |

- 流星群: https://www.nao.ac.jp/astro/basic/major-meteor-shower.html
- 大阪市RSS仕様: https://www.city.osaka.lg.jp/main/site_policy/0000000148.html / https://www.city.osaka.lg.jp/hodoshiryo/rss.xml
- 吹田市RSS仕様: https://www.city.suita.osaka.jp/about/rss.html / https://www.city.suita.osaka.jp/news.rss

RSS/Atom/RDFを解析し、URLで重複除外。日付・時刻を検証しJSTの日付で集計する。更新日しかない場合は更新日基準であることを明記。最古の日は配信上限で欠落の可能性があるため集計対象外。日付なし、形式不明、外部ドメイン、異常データを拒否。配信なしを0件として保存しない。RSSが正常だが保存可能な日付がなければ0レコードで正常終了する（取得成功と保存成功を区別）。当日は途中の件数であり、全件網羅を保証しない。

## 導入
- ZIPのルートファイルはリポジトリの最上位、world_backendと.github/workflowsは同名フォルダへ。既存SQL・取得バックエンド変更なし。5.1.0からの差分。他チャット等で同じ画面ファイルを変更していた場合は、上書き前にその差分を統合すること。
- Actions > World Log municipal feeds and meteor calendar 5.1.1 > Run workflow / main / probe / 7 / all。validated recordsと日付・値のログを確認。
- 取得確認後にWORLD_511_ENABLED=trueを登録しcollect。毎日18:25 JSTの自動実行（GitHubの実行遅延あり）。

## 検証
新規9件を含むextra系76件、既存expanded系10件合格。Chromiumの24項目模擬表示・日記連携合格。JS・Python・YAML構文、ZIP整合性確認。旧テストの固定実装件数183を下限183に変更し、新版テストで186以上と全263項目・新規IDを照合。実際のRSS取得、本番DB書込・定期実行は未確認。公式ページからRSS URLは確認できたが、RSS本文はこの環境では取得できなかった。

河川の公式実測、潮位実測、感染症統計、株価等は未実装。GloFASモデル値を淀川の観測値として代用しない。

---

<!-- 原文: NEXUS_510_UPDATE.md -->

# NEXUS 5.1.0 — 平年差・自転・潮回り・再エネ・暗号資産

263項目中183項目に取得・計算コードあり（+9、残り80）。暗号資産2項目は公開DBでの保存・表示条件確認まで書込停止。実運用済み件数ではない。

- era5_climate510: WX.05/06 と BIO.08/09。Open-Meteo Historical API https://open-meteo.com/en/docs/historical-weather-api 。ERA5同一格子1991–2020年の同月同日の平均日最高/最低を計算し、同じモデルの日別再解析値から引く。2/29は閏年のみ。気象庁観測局平年値とは別。取得期間末尾はJST当日−7日。1月1日からの日平均気温の代数和および日平均10℃超過分の積算（℃・日）を算出。日が欠ける場合は積算を保存しない。基準10℃は汎用の例で植物種別閾値ではない。基準期間は10年単位の3リクエスト、現年は年初から対象日まで。外部APIの範囲/レート制約未検証。
- iers_lod510: EQ.15。IERS/USNO Bulletin A finals2000A.daily https://data.iers.org/products/eop/rapid/daily/finals2000A.daily 、LOD_A列80–86、単位ms、UTC日界・観測側のIフラグのみ、速報値。https://maia.usno.navy.mil/products/bulletin-a 。予測は保存しない。
- kansai_renew510: PWR.18。既存の5.0.8eの電源別取得を再利用し、同一最新30分の太陽光・風力・一般水力・バイオマス合計をその4区分＋火力＋原子力の6区分合計で割る。地熱・その他・連系線・揚水・蓄電池を含まない参考比率、公式の全電源再エネ比率ではない。https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html 。
- tide_phase510: SEA.06。Astronomy Engine 2.1.19 による月太陽黄経差、JST 0時、MIRC方式の潮名推算。https://www.mirc.jha.or.jp/online/w/w-tide/knowledge/SN-det.html 。境界資料 https://www.koyomi8.com/moonage_doc.html 。観測された大阪港の潮差ではない。
- gmo_btc510/gmo_eth510: FIN.20/21。GMOコインPublic API https://api.coin.z.com/docs/ 、現物のBTC・ETH/JPY日足終値、取引所日界の開始日のJST日付。確定した足だけ記録、リアルタイム価格ではない。公開DBへの保存・再配布条件は未確認なので、通常collectではスキップ。許諾を確認した場合のみ WORLD_510_MARKET_ALLOWED=true で書込を許可する。取引API、APIキーは使わない。

## 導入
ZIPのルートファイルはGitHubの最上位、world_backendと.github/workflowsは同名フォルダへ。既存ワークフローやSQLの変更なし。Actions > World Log climate rotation and markets 5.1.0 > probe / days=14 / source=all。ログを確認後、WORLD_510_ENABLED=true を追加してcollect。定期実行07:55 JST（遅延あり）。暗号資産は上記別途許可がない限りcollectではスキップ。

## 検証
新規8件・既存86件（天文実ライブラリ試験を除外）を実行。新規を含め単体94件合格。JS/YAML構文、Chromiumの21項目模擬表示と日記表示合格。外部APIの実通信、天文ライブラリ実計算、本番保存・定期収集は未検証。株価指数、河川、全球気温、JEPX、社会統計は未実装。河川有償データ配信を回避しない。旧版バックエンドの取得処理を変更しない。

---

<!-- 原文: NEXUS_509_UPDATE.md -->

# NEXUS 5.0.9 地震・季節観測・暦拡張

263項目のうち174項目に取得または計算コードあり（11項目増、89項目未実装）。5.0.8e電力修正版を前提とし、既存のバックエンドを上書きしない差分。5.0.8の実保存は別途確認すること。

- jma_quake509: 気象庁のPULL型長期Atomフィード https://www.data.jma.go.jp/developer/xml/feed/eqvol_l.xml と VXSE53（https://xml.kishou.go.jp/xmlpull.html）。EQ.03/04/06/07。震度1以上の国内観測に関する掲載電文のみを地震IDで重複排除し、最新報・訂正・取消を処理。近畿は滋賀・京都・大阪・兵庫・奈良・和歌山の観測有無による。震源域で分類しない。フィード最古日を除外。完全な日別地震カタログではない。掲載なしの日はゼロとしない。フィード外に出た電文・取消後の既保存レコードの完全な訂正追跡は未実装。防災判断は公式情報を利用。
- jma_season509: 大阪管区気象台 https://www.data.jma.go.jp/osaka/kansoku/seibutsukisetsu.html 。BIO.01–05。公開表の全掲載年を、観測日付に保存（指定daysに限定しない）。落葉はイチョウとカエデの別系列。季節外の空欄はゼロにしない。
- astro_calendar509: AST.28 七十二候（略本暦名、正午JSTの太陽黄経5度区分、立春315度起点）、AST.29 惑星可視候補（朝夕の市民薄明時に高度10度以上の水星・金星・火星・木星・土星、天候・明るさ・地形を考慮しない）。Astronomy Engine 2.1.19。https://eco.mtk.nao.ac.jp/koyomi/ 。過去days日と未来7日。実際の可視性ではない。
- 既存の過去日参考値パネルでFIN.11/12/14–16・SW.14の取得元フィルターを修正。選択日当日の集計や日記JSONには加えない。

## 導入
ZIP内のルートファイルはリポジトリ最上位、world_backendと.github/workflowsは同名フォルダへ。既存のextra508.py/test_extra508.pyは変更しない。既存ワークフローを削除しない。Actions > World Log quake season and calendar 5.0.9 > probe / days=7 / source=all。ログを確認し、WORLD_509_ENABLED=true の設定後にcollect。定期実行07:50/19:50 JST（GitHub側の遅延あり）。SQL追加なし。

## 検証・限界
合成単体試験11件、既存75件、Chromium模擬表示、JS/YAML構文を確認。環境のDNS制約により外部実通信不可、astronomy-engine未導入のため実ライブラリ計算試験未実施。GitHubのprobeで検証する。河川・株価指数・全球気温は未実装。河川の数値配信については https://www.mlit.go.jp/river/event/main/datahaishin/index.html を確認。有償配信や取得制約を回避しない。

---

<!-- 原文: NEXUS_508_UPDATE.md -->

# NEXUS 5.0.8 電力・地磁気拡張

5.0.7の和暦修正を維持。263項目中163項目に取得コードあり（18項目追加、100項目未実装）。今回の18項目は合成データ試験のみで、現行公開ファイルとの実通信は未検証。従来のDB・個人データ・既存ワークフローは削除しない。

## 取得元
- kansai_demand: 関西電力送配電でんき予報CSV。公開列定義 https://www.kansai-td.co.jp/denkiyoho/explanation-popup.html 。候補URL https://www.kansai-td.co.jp/yamasou/juyo1_kansai.csv は過去の公開資料から特定。現行アクセス・利用条件の確認が必要。
- kansai_mix: 関西エリア月別需給実績CSV。公式案内 https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html 。候補URLパターン https://www.kansai-td.co.jp/interchange/denkiyoho/area-performance/eria_jukyu_YYYYMM_06.csv は過去の公開資料から特定。現行ファイルの列・単位・URLの実証はprobeで行う。不明な単位は推測しない。
- kyoto_dst: 京都大学 WDC Kyoto HAPI https://wdc.kugi.kyoto-u.ac.jp/hapi/ 、hour_dst/dstValue。非商用学習・出典表示、提供元の利用規則に従う。速報・暫定値を含む。

## 定義
PWR.01 最新実績、02 日最大（当日は取得範囲のみ）、03 日電力量（全24時間/48区間のみ）、04 当日ピーク予測、05 同時刻の供給力想定、06 使用率、07 算定予備率（公式広域予備率ではない）、08–17 電源別最新30分平均・正味蓄電池/連系線、SW.14 日内最低Dst。供給力は発電実績合計とは区別する。PWR.18–20、河川等は今回未実装。過去日・未公表・欠測にゼロを挿入しない。

## 導入
差分ZIPのルート、world_backend、.github/workflowsを対応する場所に上書き。world507-extra.ymlなど既存ワークフローは残す。Actions > World Log power and Dst 5.0.8 > probe / days=7 / source=all。3ジョブの取得結果・欠測・利用条件を確認してから WORLD_508_ENABLED=true を設定し collect を実行。定期実行は07:45・19:45 JSTを設定（GitHub側の遅延あり）。SQL追加不要。probeは書き込みなし。現行CSVへのアクセスに失敗した場合はURL・列を再調査する。

## 試験
新規合成単体試験6件、既存55件、JS構文、YAML構文、模擬ブラウザ表示合格。天文ライブラリ試験、外部通信、本番保存・表示・定期実行は未検証。

---

<!-- 原文: NEXUS_507_UPDATE.md -->

# NEXUS Ver.5.0.7 — 国債・資源価格・宇宙天気

5.0.6aの参考値表示と5.0.6の修正版を基礎に、11項目・9取得元を追加。263項目の台帳を維持する。145項目に取得経路あり（本番稼働確認済みの件数ではない）。残り118項目は未実装。既存SQL・個人データ・従来ワークフローは変更不要。

## 追加項目
- FIN.11 財務省の日本10年国債主要年限金利（%） https://www.mof.go.jp/jgbs/reference/interest_rate/index.htm
- FIN.12 米国10年国債コンスタントマチュリティ利回り（%）：Board of Governors / FRED DGS10
- FIN.14 WTI現物（USD/bbl）：EIA / FRED DCOILWTICO
- FIN.15 Brent現物（USD/bbl）：EIA / FRED DCOILBRENTEU
- FIN.16 Henry Hub天然ガス現物（USD/MMBtu）：EIA / FRED DHHNGSP
- SW.03 GOES 0.1–0.8nm X線観測最大（W/m²）
- SW.04 GOES掲載フレア最大クラス（該当イベントがない日は空欄）
- SW.16、SW.17 NOAA閾値によるS/R相当レベル（公式警報ではない）
- SW.18、SW.19 GOES積分陽子（>=10MeV）・電子（>=2MeV）フラックスの取得範囲内最大

FREDの元データと利用条件： https://fred.stlouisfed.org/legal/ 、各 series の注記。公開データのみを個人の非商用学習目的で利用し、出典を付与する。財務省の第三者権利等の注意事項も運用時に確認する。相場の日付は提供元の観測日。休日・未公表日はゼロ補完しない。GOESはJST日集計で、当日は部分日、過去も品質・欠測に留意。約7日分のローリング製品で古い日は復元できない。データの値はサンプルで実証しておらず、実HTTPの動作試験が必要。

## 導入
1. 差分ZIPを解凍し、ルートのファイル、world_backend配下のファイル、.github/workflows/world507-extra.ymlを対応する場所に上書き/追加。既存ファイルやワークフローを削除しない。
2. GitHub Actionsで World Log finance and space 5.0.7 を開き、probe / days=14 / source=all。9ジョブのログを確認。probeはDBに書き込まない。
3. 全取得元を確認してから Repository variable WORLD_507_ENABLED=true を作成し、collect / days=14 / source=all。既存のWORLD_SUPABASE_URL・WORLD_SUPABASE_SECRETを利用。定期処理は設定上07:20・19:20 JST（GitHubの遅延あり）。
4. Portalを再読込し、当日値・参考値・取得元・集計期間を確認。SQLの追加実行は不要。

## 検証
合成データ単体テスト：新規11件、既存13+10+14+4件合格。JavaScript構文、YAML構文、ブラウザ模擬表示（既存10項目+新規3項目）、台帳263項目を確認。実API通信・Supabase保存・定期運用は未検証。天文ライブラリ再試験は未実施。金融・宇宙天気以外の未実装項目（関西電力、河川等）は本版で追加していない。国交省水文水質DBの自動取得制約を尊重し、許諾された代替手段を要調査。

---

<!-- 原文: NEXUS_506_UPDATE.md -->

# NEXUS 5.0.6 — 一括拡張（2026-12-07）

## 基準
ユーザー提供 `study-portal-main.zip` (commit b8c40999a91ed4b14f22099cccb85e60e7169f15) を使用。5.0.5の画面修正を統合し、潮位取得の既存修正版を保持。SQL・既存の学習データ・日記・認証・接続設定を変更しない。263項目の定義は全て維持。

## 実装状況
- ZIP時点の93項目 + 潮位6項目表示修正 = 99項目。
- 11取得元、36項目の追加経路（平均気温は既存項目に新規取得経路を追加、35項目は純増）。
- 合計134/263項目に取得・計算コードあり。保存値のある項目数、本番の取得成功率ではない。
- 残り129項目は未実装。候補提供元・確認事項を全件台帳およびGUIに保持。

## 配置・起動
1. 差分ZIPのルート10ファイルをリポジトリ最上位に上書き。`NEXUS_506_UPDATE.md` は説明書（任意）。
2. `world_backend/extra506.py`, `test_extra506.py`, `test_expanded.py`, `test_browser506.py` を `world_backend/` に配置。
3. `.github/workflows/world506-extra.yml` を `.github/workflows/` に配置。既存の4ワークフローは削除しない。
4. Actions `World Log extended 5.0.6` → Run workflow → main / probe / 7 / all。probeは書き込みなし。11ジョブの結果を個別確認する。
5. 提供元利用条件の確認・実通信結果の検証後、`WORLD_EXTRA_ENABLED=true` をRepository variableに設定。collectを実行。日次運用はJST 07:35と18:35。GitHub Actionsのscheduleは遅延しうる。部分失敗は他ジョブと分離する。未対応ソースを成功扱いしない。
6. Pagesデプロイ成功後、Portalを開いてバージョン5.0.6と潮位を確認。「保存済みデータを再読込」。

## 新規経路
|取得元|項目ID|
|---|---|
|om_extra_surface|WX.03,09,11,14,16,18,20; UP.27|
|om_extra_upper|UP.06,07,16,20,23|
|om_extra_conv|UP.26,30|
|om_extra_air|AIR.14|
|om_extra_marine|SEA.12,18,19|
|noaa_solar_daily|SW.01,02,05|
|noaa_kp_series|SW.12,15|
|noaa_plasma|SW.06,07,08,11|
|noaa_mag|SW.09,10|
|ecb_fx|FIN.07,08,09,10,23|
|usgs_japan_box|EQ.02|

予報・推算・速報を区別。前日差はモデル予報内の前日平均と当日平均の差。卓越風向は風速重み付きベクトル方向。LCLは地表空気塊の近似高度（地上高）。CINは抑制エネルギーの絶対値の最大。水蒸気量の1 kg/m²は1 mm換算。AQIはUS方式のモデル時別値の日最大。太陽風は最新有効1分値で日平均ではない。太陽日次データはUTC暦日、為替はECB欧州営業日基準、休場日は記録しない。日本周辺地震は固定矩形のUSGSカタログ件数であり、国内有感地震数ではない。

## 検証と制約
ローカルの既存気象・地震等13件、拡張既存10件、潮位4件、新規14件（合計41件）合格。YAML、JS構文チェック合格。ブラウザ模擬試験で潮位6項目と新規4項目の表示確認、全263項目台帳・日記連携を維持。天文ライブラリはこの環境にないため、天文実計算テスト再実行なし。ユーザーによる5.0.4本番表示は既に確認されている。外部API実通信はこの環境のDNS制約により未検証。新規ソースの通信・実DB書込はGitHub側でprobe/collectが必要。

関西電力の公式ページは確認したが、現行CSVの実ファイルと列を取得できず未実装。河川は観測所IDを確認したが現行時系列データ・再利用条件未確認。全球気温は全格子または観測網の対象定義が必要で、主要13都市の値では代替しない。株価等は再配布条件の確認が必要。社会/生物は週次・随時・季節・本人観察など、日次自動取得できないものをゼロとしない。

## 参照
- https://open-meteo.com/en/docs
- https://open-meteo.com/en/docs/air-quality-api
- https://open-meteo.com/en/docs/marine-weather-api
- https://services.swpc.noaa.gov/text/daily-solar-indices.txt
- https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json
- https://www.spaceweather.gov/products/solar-wind
- https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html
- https://earthquake.usgs.gov/fdsnws/event/1/
- https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html
- https://www1.river.go.jp/cgi-bin/SiteInfoDetail.exe?ID=306041286606130

---

<!-- 原文: NEXUS_505_UPDATE.txt -->

NEXUS 5.0.5 大阪港の天文潮位追加（パイロット）
既存5.0.4の機能・DBを保持。差分ZIP内のファイルを同名パスにアップロード。
1. Actions → World Log tide 5.0.5 → mode=probe, days=7。
2. 成功後、GitHub Actions Variables に WORLD_TIDE_ENABLED=true を追加。
3. mode=collect, days=7 → Portalで対象日の海洋カテゴリを確認。
日次06:40 JST予定（GitHub Actions遅延あり）。過去最大30日＋未来7日。
SEA.01–05,07 の6項目。潮位表基準面の天文潮位であり、実測・高潮予測ではない。日内潮位差は当日の毎時値と満干潮イベントの最大−最小による近似。潮回り・実測潮位・潮位偏差・河川は未実装。
気象庁公式仕様：https://www.data.jma.go.jp/kaiyou/db/tide/suisan/readme.html
大阪潮位表：https://www.data.jma.go.jp/kaiyou/db/tide/suisan/suisan.php?stn=OS
固定幅の合成試験で公式表示の参照日を確認。GitHub上で実通信・保存・表示を要確認。既存ワークフロー・SQLは変更不要。

---

<!-- 原文: NEXUS_504_UPDATE.txt -->

NEXUS Ver.5.0.4 天文計算の追加（実行確認前のパイロット）
5.0.3の表示改善を保持。SQL・既存収集元・既存ワークフローは変更しない。
差分ZIP内のファイルを同名パスへアップロード。world_backend/の3ファイルと.github/workflows/world504-astro.ymlは必ず該当ディレクトリへ。
Actions → World Log astronomy 5.0.4 → Run workflow → mode=probe, days=7。依存ライブラリをハッシュ固定してインストールし、参照日試験を実行。probeはDB書き込みなし。
成功を確認してから Settings → Secrets and variables → Actions → Variables → New repository variable → WORLD_ASTRO_ENABLED=true。続けて mode=collect, days=7。毎日06:20 JST予定（GitHub Actions遅延あり）。過去最大30日＋将来7日の天文計算。既存WORLD_ENABLED_SOURCESは変更不要。
AST.01–27を計算。既存の日の出/日の入り/可照時間の3項目と別系列、24項目は新規。月齢・照明率等はJST正午、塚本代表点・標高0m。月出入なしは該当なし。計算値であり観測ではない。二十四節気は正午時点の太陽黄経区間。
ローカルでは依存ライブラリの取得不可のため天文実行試験は未実施。構文と既存テストを確認。GitHubのprobeで初回実行。国立天文台照合、本番保存、表示は未確認。河川・電力・経済は今回未実装。

---

<!-- 原文: NEXUS_503_UPDATE.txt -->

NEXUS Ver.5.0.3 — 世界観測画面の改善版
既存5.0.2配布ZIPとUSGS count2修正版から作成。今回は表示改善のみ。新規取得元、DBスキーマ、個人データ保存形式、定期ジョブの変更なし。
変更：世界観測・日記の両方で選択日の保存済み全項目を分類別表示。地点・提供元・データ種別ごと最新スナップショットを採用。各都市を省略しない。未取得項目は別の折りたたみ。可照時間等を時間・分表示。原典・詳細、従来の全263項目台帳と統合JSON機能を維持。
検証：Node構文チェック、既存Pythonテスト23件、既存ブラウザモック、追加ブラウザモック（複数地点・最新版・時間変換）合格。実Supabase・GitHub Pagesへの展開確認は未実施。
配布：差分ZIPは同名のフロントエンド7ファイルをリポジトリのルートへ上書きするためのもの。既存バックエンドと.githubはそのまま。SQL不要。全体ZIPは元5.0.2＋修正版USGSを含む復旧用で、GitHub現行版との全体一致は未確認。

## NEXUS fast1 – Osaka observation overview
- Fetch daily station/metric index and one representative per metric, preserving all other series; load all stations and comparison days only on detail open.
- Show cached overview while refreshing, then render before historical/reference queries complete. Full JSON/CSV/diary exports query all records on demand. No schema or collector changes.
- Comparison errors and offline cache are labeled; selected stations are never substituted across locations.
