# NEXUS / Study Portal development rules

Applies to all contributors and AI-assisted development. Read this before edits.

1. Read the current GitHub main commit and relevant files, including this file. Report the exact base SHA. If access fails, stop remote edits; do not silently substitute an old ZIP.
2. Use a unique task branch and PR for code changes. Never force-push or overwrite concurrent work. Recheck main and affected files before integration; resolve conflicts explicitly. Do not merge until the relevant checks pass and approval/integration policy permits it.
3. Preserve existing metric IDs, source IDs, units, record IDs, data types, storage keys, public URLs and Supabase RPC/schema contracts. A change to any requires explicit migration and rollback planning.
4. Keep observation, forecast, reanalysis, calculation and derived series separate. Missing is not zero. Preserve provider timestamps, quality flags, provenance, location and completeness.
5. Separate behavioral changes from formatting and file moves. Prefer focused commits. Do not edit minified third-party files. Do not run historical migration generators against the current catalog without a reviewed migration.
6. Catalog master: world500_catalog.json. Browser projection: world500-catalog.js. Update the master first, run python scripts/sync_catalog.py --write, then verify. Do not assume this also regenerates historical ledgers.
7. No secrets in code, logs, fixtures or PRs. Probe is read-only; production collection and DB migrations require explicit intent. CI must not use production secrets.
8. Add regression tests with realistic, legally reusable provider fixtures (or clearly identified synthetic fixtures). Report static, unit, integration, browser and production results separately. A green syntax check is not proof of successful data collection.
9. Preserve PWA loading order and offline behavior; test service-worker/cache changes in isolation. Do not delete old files until consumers and rollback paths are verified.
10. In every change report: base/head commits, changed files, additions/deletions, WinMerge-style before/after excerpts, reasons, impact, test results, remaining risks, full diff URL and rollback procedure.

Architecture and migration sequencing: docs/REFACTORING.md.

11. `world500.js` is generated. Edit `frontend/world/` source files and run `python scripts/build_world.py --write`; CI checks bundle parity. When importing legacy main changes, port them into the source before regenerating.

12. `world-encyclopedia.js` is generated. Edit `frontend/encyclopedia/` source and run `python scripts/build_encyclopedia.py --write`; keep individual article JSON edits independent of the runtime bundle.

13. `portal4.js` is generated. Edit `frontend/study/` sources and run `python scripts/build_study.py --write`; preserve packet syntax, record paths, registration and undo semantics.

14. Use `python scripts/collector_inventory.py --json` before changing collection workflows. Follow `docs/CONFIG_NAMING.md` for semantic configuration naming and alias compatibility; do not add new version-number flags or delete legacy settings before migration verification. Migrated families use `world_backend/collector_registry.json` and `collector_runner.py`; preserve existing schedule, enable flags, source IDs, and special provider guards until a reviewed migration explicitly changes them.

15. Run the browser-regression CI job before integration; never substitute static syntax checks for browser validation. Use mocked fixtures or blocked network for automated browser tests, and report real service-worker, production DB, and provider tests separately.

16. Style: Python four spaces and snake_case for functions/variables, PascalCase for classes; JavaScript two spaces and camelCase for internal functions/variables, PascalCase for classes, UPPER_CASE for constants. Use descriptive names and preserve external keys, provider identifiers and compatibility exports. Run `python scripts/code_quality.py --format` after installing `tests/requirements-style.txt` and `npm ci`; CI checks formatting and rejects increases in naming violations. Do not expand the baseline to hide new debt. Generated bundles and vendor files are not independently formatted; HTML inline scripts and data assets require a separate reviewed migration.

17. UI ownership: preserve the latest main Command Center layout, visible module names and navigation IDs during internal refactoring. Before editing, compare current main and the task branch, incorporate parallel UI changes explicitly, and retain their browser regression assertions. Never restore older labels or styles from a stale source or cached bundle. UI changes need a dedicated task or explicit user direction.

18. Data integrity ownership: use the canonical metric catalog and source-specific quality rules. Distinguish observed, forecast, estimated, reanalysis, theoretical and derived values; unreviewed is not verified. Never fabricate missing values or silently rewrite stored records. Audit read-only first; classification and record-ID migrations need reviewed revisions and rollback. Never publish production exports or credentials in CI.

19. Integration ownership: follow [docs/INTEGRATION_MANAGEMENT.md](docs/INTEGRATION_MANAGEMENT.md) and the live [integration ledger #249](https://github.com/SatoshiSuzuki3104/study-portal/issues/249). Development remains parallel; main integration is serialized by the designated integration coordinator. Before any merge, consult the ledger, reserve the integration slot, verify the current main and exact PR head, check required CI and conflicts, and record the result. Do not independently merge shared-file changes or bypass branch protection. A chat or issue is not an enforced lock; if coordination cannot be verified, stop the merge and report the blocker. Do not close another task's PR unless its replacement and unique changes have been verified.

20. CI failure containment (all AI and human contributors): before each push or PR update, run `python scripts/preflight.py --fail-fast` (or the compatible `bash scripts/ci_preflight.sh`) from a checkout with the pinned core/style dependencies and npm packages installed (see script header). Fix any failure before pushing. If local execution is unavailable, report it as unverified; never claim local success or repeatedly push speculative corrections. Group coherent changes into one commit/update, do not repeatedly sync unrelated main changes while work is in flight, and coordinate shared-file fixes via #249. Diagnose the first actual failed step at the exact head SHA; distinguish cancelled/superseded runs from failures and do not retry unchanged deterministic failures. When changing a shared cache or collector workflow, update its regression contracts in the same PR; do not weaken assertions. A successful preflight does not replace any remote CI, browser or provider verification. Existing required checks, notification settings, and production collection remain unchanged.

21. 全部門共通の最適化原則。着手前に #249 と他担当のPRを確認し、類似する関数・クラス・モジュール・CSS・検査を横断検索する。既存実装の再利用・拡張を優先し、同じ目的のエンジンやコピーを増やさない。
22. DRY・KISS・YAGNIに従い、共通UI、取得、グラフ、図鑑、キャッシュ、日時処理、品質検査を適切なモジュールに集約する。教材データは実行コードから分離し、既存エンジンを設定・項目データで拡張する。700項目に個別エンジンを作らず、1万・10万・100万項目への拡張を見据える。
23. 機能・学習効果・科学的真正性を保ち、保守負担・計算資源・通信量を抑える。不要な依存、過剰な抽象化、件数目的の重複テストを避ける。旧実装・未使用コードの存置には根拠を示し、削除前に利用元・互換性を確認する。行数削減のために可読性・安全性・精度を犠牲にしない。
24. PRには既存の提出書式（.github/pull_request_template.md）の最適化実績を記入する。実測・推定・未測定を明示し、実行コード・教材データ・テスト・生成コードの行数を別々に集計する。

25. 継続指示・引継ぎと最適化の検証：短い継続指示は、既存の担当範囲・統合規則の内側で次の有意義な実作業を行う指示として扱い、安全措置の迂回を許可するものではない。新規追加の必要性・再利用の証拠・未測定事項を明示し、独立品質保証と統合担当は不必要な重複を検出する。既存検査を優先し、冗長な監視基盤を増設しない。阻害要因で進めない場合は同一検査を反復せず、固有成果と未解決事項を台帳へ引き継ぐ。担当固有の任務が完了した場合はチャット終了可否を明示する。
