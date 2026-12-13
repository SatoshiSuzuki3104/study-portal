# NEXUS 開発担当者オンボーディング・知識索引

- 文書状態: 初版・基準コード照合済み（部分監査）。全仕様・本番稼働の保証ではない。
- 更新日: 2026-12-10 JST
- 対象: package.json 6.0.0 / [監査基準コミット](https://github.com/SatoshiSuzuki3104/study-portal/commit/243519570e11c6d65ee031be1e27b0a094d8d454)
- 管理担当: 技術文書・ナレッジマネジメントグループ。統合判断は中央統合責任者。
- バージョン番号が一致しても同一コミットとは限らない。実作業開始時は最新mainと対象PRを再確認する。

## 1. 最初に読む文書

| 順序 | 正本 | 目的 |
| --- | --- | --- |
| 1 | [AGENTS.md](../AGENTS.md) | 全担当必須の作業規則 |
| 2 | [統合管理](INTEGRATION_MANAGEMENT.md) / [台帳 #249](https://github.com/SatoshiSuzuki3104/study-portal/issues/249) | 最新優先順位、担当、承認・統合枠 |
| 3 | [Preflight](PREFLIGHT.md) | ローカル品質検査、依存導入 |
| 4 | [リファクタリング方針](REFACTORING.md) | モジュール境界と不変条件 |
| 5 | [データ真正性](DATA_INTEGRITY.md) | 観測値の分類、出典、移行制約 |

README.md、IMPLEMENTATION_SPEC.md、TEST_REPORT.txt は旧版を含む記録。そこに記された導入手順、対象件数、試験結果を現行の事実として流用しない。READMEの先頭は5.0.2、package.jsonは6.0.0。文書が矛盾する場合は現行コードと最新の所有者指示・台帳を確認し、矛盾を報告する。過去の仕様の消去は不要。

## 2. 構造の概略（基準コミットでのコード・規則照合）

```mermaid
flowchart TD
    B[ブラウザ PWA] --> S[学習・実務 UI]
    B --> L[世界観測遅延ローダー]
    S --> P[端末保存]
    S --> C[クラウド同期]
    C --> D[個人データ Supabase]
    L --> W[世界観測 UI]
    W --> O[公開観測データ]
    A[収集 workflow] --> R[収集 runner / adapters]
    R --> O
    M[観測マスター] --> W
    B -. オフラインキャッシュ .-> SW[Service Worker]
```

概念図であり、全通信・依存・認証経路を列挙したものではない。個人データと公開観測データは論理用途の区分であり、別Supabaseプロジェクトであることを意味しない。実DB・本番通信・端末表示は未調査。

| 関心領域 | 根拠となるコード・契約 | 関連文書 |
| --- | --- | --- |
| PWA入口・キャッシュ | [sw.js](../sw.js) の ENTRY、ASSETS、CACHE | [起動監査](FULL_STARTUP_AUDIT.md) |
| 学習・実務 | [portal4.js](../portal4.js) 冒頭の生成宣言、frontend/study/ | AGENTS.md 第13項 |
| 端末保存 | [storage.js](../storage.js) の IndexedDB、initialize、flush、recovery、exportAll | [ブラウザ資源監査](BROWSER_LIFECYCLE_AUDIT.md)（保存仕様そのものではない） |
| 個人クラウド同期 | [cloud.js](../cloud.js) の REST/Auth、同期処理 | AGENTS.md 第3・7項、[#512](https://github.com/SatoshiSuzuki3104/study-portal/issues/512) |
| 観測UI | [world-loader.js](../world-loader.js)、frontend/world/、world500.js | [観測画面](OBSERVATION_DASHBOARD.md)、AGENTS.md 第11項 |
| 百科事典 | frontend/encyclopedia/、world-encyclopedia.js | AGENTS.md 第12項 |
| 観測データ定義 | world500_catalog.json、world500-catalog.js | [データ真正性](DATA_INTEGRITY.md) |
| 観測収集 | [collector_registry.json](../world_backend/collector_registry.json)、collector_runner.py | [設定命名](CONFIG_NAMING.md)、[運用監査](WORLD_OPERATIONS_AUDIT.md) |
| 観測DB | [setup.sql](../world_backend/setup.sql)（初期スキーマのみ） | [アクセス監査](OBSERVATION_ACCESS_AUDIT.md)、[容量](OBSERVATION_STORAGE_CAPACITY.md) |
| CI | [nexus-quality.yml](../.github/workflows/nexus-quality.yml)、[preflight.py](../scripts/preflight.py) | [Preflight](PREFLIGHT.md) |

生成物の直接編集は禁止。world500.js、world-encyclopedia.js、portal4.jsはAGENTS.md記載の生成元から更新する。観測カタログはマスターを更新して同期する。新しい担当者は対象ファイルだけでなく関連する生成元・テストも確認する。

## 3. 安全な業務開始チェック

1. 最新main SHA、既存PR・Issue、台帳 #249 を確認。担当の変更パス、依存PR、重複候補、優先順位を決める。
2. 学習履歴消失等のP0を優先。#512の復旧済み判定は統合管理・実機検証を参照する。空表示だけでデータ消失と断定しない。アプリデータ削除、リセット、無断上書き、実データを用いた開発試験をしない。
3. 独立ブランチで作業し、テストはmock/fixture・隔離環境を用いる。本番への試験通信・本番Secrets・個人データのログ出力は避ける。
4. [Preflight](PREFLIGHT.md) に従う。ローカル検査、正式CI、ブラウザ、実機、本番データ確認は別々に記録。API作成コミットのローカルフックは自動適用されない。
5. PRに基準SHA・head・差分・根拠・検査結果・未確認事項・rollbackを記載。中央担当だけがmainに統合する。所有者承認と技術レビューの条件は #249 の最新規則に従う。未実施の承認や検査を捏造しない。

## 4. 文書の一次監査と今後の整備

| 領域 | 基準時の状態 | 次の作業 |
| --- | --- | --- |
| README | 旧版を含む1,987行、先頭5.0.2 | 現行案内を分離・索引リンクを追加（共有ファイルなので調整後） |
| 実装仕様 | 687行、5.0.2等の旧版記録を含む | 現行契約と歴史的仕様を分離 |
| テスト報告 | TEST_REPORT.txt 166行 | 現行CI・検査種別・証跡の索引。古い合格を転用しない |
| 開発者手順 | AGENTS、Preflight、統合管理あり | 本文書から参照し重複記述を避ける |
| 構成図・データフロー | 本文書は概略のみ | 全入口・モジュール・保存契約のコード照合 |
| API・DB | コード/SQLと個別監査文書あり | 全RPC・RLS・migration・ローカル/本番の境界を棚卸し |
| 障害対応 | 個別監査・Issueあり | SRE・データ保全担当と復旧runbookを作成 |
| 機能・操作、変更履歴 | 旧README等に記録 | 現行機能索引と実マージの履歴を分離 |
| ADR | 専用台帳は今回未確認 | 設計担当と既存の判断記録を照合してから追加 |
| 自動生成 | 既存生成・棚卸し手段あり | 下記の正本を再利用。追加CIは別PRで検討 |

docs/ のディレクトリ一覧と主要文書を照合したが、全ファイル・全PRの内容比較は未完了。未確認の文書を不存在とは断定しない。

## 5. 文書の更新規約（提案）

各仕様書に対象バージョン、根拠コミット、コードパスとシンボル、更新日、文書管理担当、検証範囲、未確認事項を記す。状態は「提案」「コード照合済み」「検査済み（検査種別を明記）」「旧版記録」などを区別する。決定事項はADRまたは既存正本へのリンクとし、同じ仕様を複数文書に複製しない。仕様変更PRは関連文書の更新要否を記録する。文書だけの変更も独立PRで管理する。

自動化は [REPOSITORY_HEALTH.md](REPOSITORY_HEALTH.md) の repository_health.py、AGENTS.md の collector_inventory.py --json、既存catalog・registry・生成器を優先利用する。ファイル数・CI結果・観測ID数などの変動する値は基準SHA付きの生成結果を参照し、手書きの常設値にしない。自動生成は実動作や科学的検証の代替ではない。最初は手動読み取り専用で検証し、追加ワークフローや本番通信は無断導入しない。

## 6. 初版の検証・ロールバック

基準コミットの主要ファイルと docs/ 一覧を読み取り、既存文書の参照を再利用した。概念図の実レンダリング、ローカルpreflight、正式CI、全API/DB仕様、本番・実機は未確認。本文書だけの追加であり、既存README、コード、DB、収集設定を変更しない。必要時は中央担当がこの文書PRのマージコミットをrevertする。
