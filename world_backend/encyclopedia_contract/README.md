# NEXUS 世界観測百科事典｜制作契約 v1（実装 5.2.8）

基準：ユーザー提供 GitHub ZIP、commit `3febbd3f1ddc66e522839da1e73ac5796b43b8de`（ZIPコメント）、基準版5.2.7。観測マスタ700項目、旧分類別解説10件。基盤適用後、以下を用いる。**別チャットの制作成果を同一ID以外と競合させない。**

## 1. 置き場所と反映

リポジトリルート相対パス（余分な親ディレクトリなし）。各制作ZIPに原則以下だけを入れる。

```
assets/world-encyclopedia/items/WX.XX.json
assets/world-encyclopedia/status/WX.XX.json
assets/world-encyclopedia/figures/WX.XX/<図名>.svg
assets/world-encyclopedia/notes/WX.XX/CHANGELOG.md
assets/world-encyclopedia/notes/WX.XX/VALIDATION.md
```

`WX.XX` は説明用表記。実際は現行マスタの正式ID（例 WX.02）。画像を作ったときだけ該当IDの図版を追加。PNG/JPEG/WebPも可。既存の図版を参照する場合は現行リポジトリで実在確認する。図版名は小文字英数・ハイフン・アンダースコアのみ、将来の改訂では `diagram-r4.svg` のように版を区別することを推奨。

個別本文だけでも詳細画面に反映されるが、**一覧・整備率に反映するため同じIDの status JSONを必ず同一コミットに含める。** 他ID、共通manifest/分類JSON/CSV/JS/SW/HTML/SQL/Actionsを制作ZIPに含めない。既存観測IDの新規発行、削除、観測取得変更は禁止。新規項目はrevision=1、既存の本文がある場合は現行の最大revision+1。改訂番号は不変、同一番号で本文の差し替えをしない。異なるチャットの同一ID更新は直列化し、最新の本文を読み直す。

GitHub mainに2個のJSONと図版をコミット→従来のPages配信完了→アプリ再読込。選択項目のみ本文を取得。上部は既存の動的観測表示、次にWikipedia導入、4タブ（基本・原理・評価・実務）、関連・出典・学習状態。既存画面と保存方式を維持。APIキー、SQL、probe、collect、Actions変数の変更は不要。

## 2. JSON

UTF-8、BOMなし、厳密なJSON、重複キー禁止。スキーマ `item.schema.json`, `status.schema.json`。`version:"5.2.4"` は旧グループ互換のデータ版、`contract_version:1` は新規格版。アプリ版と別。wrapperのcategoryとitemsの単一キー、entry.metric_id、status.metric_id、ファイル名、観測マスタの正式名称・単位を完全一致させる。単位が空文字のマスタはそのまま空文字。例は実稼働対象の `items/WX.01.json`、`status/WX.01.json`。

- `wikipedia`: summary（独自の日本語要約）、scope（直接記事か上位概念か）、difference（公式指標と違い）、checked_at、ja/en（title、httpsの当該言語版URL。片方が確認不能ならnullにし理由をscopeに明記。最低片方確認必須）、attribution。200～500字目安。著作権遵守、引用・翻案をする場合は版、帰属、ライセンス、変更、継承条件を明記。Wikipediaの実行時APIは禁止。
- `article.version:1`, `title`, `lead`, `sections`: basic/theory/evaluation/practiceの4キー。各タブは章の配列。章はtitle, depth（入門・標準・発展など）、blocks, refs（同entry.referencesのid）。タブ内容は原制作規約を厳守し、合計4500～9500字目安、複雑さに応じ調整。各章は独立した科学的な説明。
- blocks: `text`/`key` はtext文字列、`math` はlatex（区切り文字なし）とnote（記号/単位/条件）、`figure` はarticle.figures内のid、`quiz` はquestionとanswer。`simulation` は既存WX.01のlag/balanceのみ（新規IDから自由なJSを挿入しない）。HTML/JS/iframe/外部埋め込みは禁止。
- JSONの中でLaTeXのバックスラッシュは必ずエスケープ。textのインラインは `\\(T=273.15+t\\)`、別行は `\\[Q=mc_p\\Delta T\\]`、mathのlatexは `\\frac{a}{b}` のように保存（いずれもJSONソース上の表記）。MathJax同梱SVG描画（base, ams）、危険なマクロ・外部リンク・ファイルアクセス等禁止。表示確認必須。新しいライブラリを毎回追加しない。
- `article.figures` は図IDをキーとするobject、pathは百科事典ディレクトリ相対、alt/caption/sourceを必須。外部由来の画像はauthor/original_url/license/modified等の権利情報を添付。自作模式図・仮想グラフは実測でないことを明記。SVGは安全な静的画像（外部参照、script、イベント属性、foreignObject、埋込HTML等不可）。数式と図はアプリ内で実描画を確認する。
- `references`: id（一意）、organization、title、url（HTTPS）、section、checked_at。必要に応じ版・主張・ライセンスを追加。refsは実在idのみ。原典の公開状況を実際に確認。旧本文の参考資料と新規確認は区別。出典欄に表示。
- `evaluation_rules`: scalarは同一系列で数値比較が科学的に妥当な場合だけtrue。descriptionには期間・系列・単位・欠測・解釈条件。省略時は追加の統計計算不可扱い。現在値・観測時刻・比較値・学習状態は本文に格納しない。数値例は仮定を明示。予報と実測を混ぜない。
- `qualifications`: 現行資格マスタのid, name, stars（1～5）, theme（科目・関連理由）。該当なしは空配列。`related_metrics`: 現行観測マスタのid, relation。過去問は実際に照合したものだけ記録（現行画面の自動リンク生成は対象外、本文に根拠を記述）。古いentryの互換フィールドは残してよいが新規項目はarticle中心。
- status JSONのstatus = 本文のcontent_status、revision/名称/単位も一致。メタデータだけで本文の品質保証にはならない。作成済みは本文完成、出典確認済み・検証済みは実際の確認・試験結果がある場合だけ使用。記事改訂と同時に更新する。

## 3. 読み込み・互換性・索引

校閲の集計には `python world_backend/encyclopedia_contract/validate.py --repo . --audit-ledger` を使用する。監査対象をコミットした状態で実行する。正規カタログを母数として、個別本文と個別状態が一致した項目、旧版本文だけがある項目、本文がない項目を固定コミットごとに集計する。旧CSVは互換資料として保持する。

構造検査では原典の真正性、利用許諾、配信表示を判定しない。原典監査の証跡は教材の `references` と `notes/<ID>/VALIDATION.md` に、主張・式・数値・図・法令版ごとの原典URL、確認日、対象改訂、検証者種別と結果を記録する。資料の種別と未確認事項も明示する。

新規アイテムは固定IDからパスを計算するため共通manifestの変更不要。詳細を開いたとき新規JSONを取得し、旧公開manifest/旧分類JSON・旧個別JSONから該当IDを読む。正式ID・名称・単位・版・章・図参照の検査に合格し、旧本文よりrevisionが新しい場合に新規本文を採用。既存の公開JSON障害時の同梱フォールバックを維持。通信不良、404、破損、同一改訂競合・古い新規ファイルは安全な既存版または前回検証済みキャッシュで代替し注意を表示。個別本文の検証済みキャッシュは専用Cache Storage（nexus-encyclopedia-verified-v1）、古い本文で上書きしない。Cache Storage不可の端末では同一ページ内メモリのみ。閲覧済みの図版・MathJaxは既存SWネットワーク優先キャッシュ。初回オフラインで未閲覧の新規本文/図は保証しない。

一覧を開いた場合にだけ、既存manifestを即表示した上で個別statusのHEADで存在確認、存在時GETで小型JSONを取得し、最大12並列で集計を自動更新。HEAD不対応・通信エラー時はGET試行。700項目では最大700件のHEAD、存在する個別status分のGET。本文一括取得はしない。通常カード・日記・統計を表示するだけでは走らない。5分のセッション内キャッシュ、前回確認済み正の整備情報を端末キャッシュ、画面離脱で新規探索を中断。全件不通の場合は初期24件程度の失敗で残りを中止し未確認表示。集計中・未確認数を明示。GitHub Pagesの静的ホスティング（.nojekyll）を維持し共有索引ファイルを毎回更新しない方式のため初回索引には通信回数がかかる。公衆ネットワーク・端末・Pages配信条件による。外部GitHub API、追加Actions、バックエンドは不要。再読込で再確認。

## 4. 制作・検証手順

1. 最新リポジトリ/ZIP、マスタ、対象IDの旧/新本文・status、図版を確認。添付baselineは制作契約の基準版スナップショットであって以降の最新版ではない。対象が曖昧なら制作しない。実ソースと契約が合わない場合はBLOCKERSを提出。
2. 原制作プロンプトに従いWikipedia・公式資料を確認し、完全な教材を作る。今ある優れた本文を維持。現在値を固定しない。
3. 変更ファイルだけのZIPを作成。`python world_backend/encyclopedia_contract/validate.py --repo /path/to/latest-repo --pack /path/to/unpacked-item-zip` で検証（Python3、jsonschema、Pillow）。既存リポジトリに対して差分ZIPを展開する前に実施。基盤導入後のリポジトリ自体を検査するには `--repo` のみ指定。検査は構文、ID、マスタ、版、メタ整合、参照、図、危険な命令、差分の限定をチェック。出典の事実性・図の科学的正しさ・実際の組版を自動保証しない。
4. テスト環境で開いて4タブ、Wikipediaの位置、MathJax数式、図、数値比較、既存の学習状態を確認。`VALIDATION.md` に実施済み/未実施・品質評価の根拠を記録。`CHANGELOG.md` はnotes/<ID>専用とし、共通履歴は制作ZIPに含めない。ZIPパス・CRC確認。
5. 利用者がGitHubに追加する。複数IDは別ファイルなので共有JS/索引の上書きなし。同一IDの競合は解消後に適用。公開後、該当項目と整備一覧を確認。

この契約は基盤更新ZIPを適用して初めて有効。現在の公開サイトへの反映・本番認証・同期・実SW更新は未試験。実装検証の詳細は基盤ZIPのCHANGELOG.md参照。

## 5. 学習深度 v3.2（追加契約）

個別entryの任意フィールド `learning_depth` は版1。L1/L2はseconds、paragraphs（プレーンテキスト）、figures（既存図ID）、chapters（tab/index/title）、refs（既存出典ID）。L3はseconds=900と順序付きchapters。各章にblocks（index/type）を指定し既存原本を再利用する。indexは0始まり。titleとtypeは参照ずれ検出用のガードであり、章・ブロックの並びを変更する場合は参照も同じrevisionで更新する。L4は従来の全章をそのまま表示する。旧記事ではL1〜L3は準備中となる。段階切替は学習記録を変更しない。本文・statusのrevisionを同時に更新すること。実機、出典原典、CIの確認前に検証済みへ昇格させない。
