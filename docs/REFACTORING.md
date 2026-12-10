# NEXUS maintainability migration

Baseline: b24698b49b34247ef30a57609e08226fa44f18c6 (main). 700 metric entries, 24 existing collector workflows. This is a staged refactor, not a replacement product.

## Invariants
- Preserve GitHub Pages URLs, offline cache, personal learning state and Supabase contracts.
- Preserve source and metric identity and historical data; no schema migration in phase 1.
- Production workflow schedules and enabled-source variables remain unchanged.
- Use independent PRs with explicit dependencies; do not merge unverified code.

## Work packages

| Phase | Target | Acceptance |
|---|---|---|
| 1 | Rules, static CI, pure Python primitives, catalog parity | Core regression tests pass; no runtime configuration or DB changes |
| 2 | Formatting and naming | Formatting-only diffs; Python AST and JS/browser regression checks; stable compatibility exports |
| 3 | Frontend separation | API, cache, statistics, charts, UI and encyclopedia modules; unchanged UI and storage behavior; browser tests for navigation, offline and mobile |
| 4 | Source registry and catalog | Canonical source/location/metric metadata; deterministic generation and parity tests; historical ledger migration audited separately |
| 5 | Backend adapters | Provider-focused modules; legacy entrypoints delegate; real response fixtures, preserved IDs and quality flags |
| 6 | Workflow rationalization | Map source schedules, flags, dependencies, budgets and concurrency; shared runner; compare run coverage before retiring workflows |
| 7 | PWA and type safety | Versioned cache strategy, offline/upgrade regression, gradual JSDoc/TypeScript checks |
| 8 | Cleanup and rollout | Remove confirmed dead files only; staging and production verification; rollback documented |

## Current layout and intended boundaries
- world500.js: currently API, cache, rendering, state, statistics and source definitions. Split pure statistics first, then IO and view modules. Do not change script loading until legacy browser tests are adapted.
- world-encyclopedia.js: split validation, loader/cache and rendering; preserve independent per-item content and status files.
- portal4.js: separate training seed data, registration services and view/state integration.
- world_backend/collect.py: phase 1 extracts pure time/hash/numeric helpers to nexus_core.py and re-exports existing names.
- world_backend/extra*.py: migrate provider-by-provider; do not rename all at once.
- world500_catalog.json is canonical for the browser catalog; historical ledger files have different semantics and are not overwritten by the new projection script.

## Verification
The phase-1 gate checks syntax, catalog parity, and selected core/JMA tests without production credentials. Existing browser and provider-specific suites need inventory and independent execution; historical tests can encode obsolete item counts. CI configuration does not automatically enforce branch protection. No live provider or database validation is implied.

## Rollback
Do not force-reset main. Before merge, close the PR if unsuitable. After merge, revert the specific merge/commit with a new reviewed commit, preserving unrelated concurrent changes.

## Phase 2A implementation
- Extracted the stable record builder to `world_backend/nexus_records.py`.
- Moved the original daily weather, USGS and NOAA provider bodies to `world_backend/nexus_adapters/` with explicit facade context. Existing function signatures, mutable source registry, legacy fetch mocks and USGS exception type are retained. This is a transitional seam; later remove the facade dependency through typed adapter configuration.
- Added adapter regression tests to CI. Production schedules and historical collection ranges are deliberately unchanged. Existing version-specific extra adapters remain to be migrated.

## Phase 3A implementation
- Imported the concurrent Osaka all-air-monitoring changes from main before touching world500.js.
- Extracted observation comparison/formatting and public data repository into factory modules under frontend/world. Existing function bodies preserved; dependencies are explicit and cache state belongs to the repository.
- A deterministic build composes the old browser entrypoint from source modules and the remaining UI template. Existing script tags, service worker paths, offline paths, and mock browser loader conventions remain unchanged. This is a transitional bundle, not yet native ES modules.
- Use python scripts/build_world.py --write after editing maintained source. CI checks parity and Node tests. Browser integration and further UI splitting remain pending.

## Phase 3B implementation
- Isolated encyclopedia validation and repository (revision precedence, metadata-only status, verified offline cache) into frontend/encyclopedia modules. Kept rendering, math, and simulations in the UI template and moved the existing bundled fallback content and images into separate source files without editing their contents.
- Generate the existing world-encyclopedia.js path using python scripts/build_encyclopedia.py --write. No changes to article IDs, JSON files, script URLs, cache keys or service worker. CI verifies generated parity and adds six offline Node tests using the current WX.01 content and mocked responses. Actual browser regression still required before production integration.

## Phase 3C implementation
- Moved fixed municipal training seeds and project ledger definitions to frontend/study modules, preserving original content verbatim.
- Extracted study packet parsing with injected conversation URL validation, and record-level capture/diff/apply operations with explicit state. Legacy function names and registration/undo event handlers remain unchanged.
- Generate portal4.js with python scripts/build_study.py --write. CI checks parity and eight offline unit tests for packet parsing and reversible record patches. Full browser and persistence regression is still required.

## Phase 4A / 6A implementation
- Added a read-only collector inventory (`python scripts/collector_inventory.py --json`): workflow names, cron in UTC, job gates, public variable names, matrix sources, entry points and concurrency overlaps. It scans the repository's current YAML conventions, not arbitrary YAML; actual GitHub configuration and run history are separate. Identical cron and shared concurrency groups are candidates for review, not proof of missed collections.
- Introduced `world_backend/collector_registry.json` and `collector_runner.py` for six daily extended collector families (507, 508, 511–514). Existing workflow schedules, flags, matrices, timeout, step order, and provider-specific guards are unchanged. The shared runner constructs argv without a shell, inherits environment without logging secrets, and returns the adapter exit code.
- The registry is currently the authority for migrated runner entry points only. YAML is still the scheduling authority; location, source and metric metadata are not yet fully unified. Specialized collection and recovery workflows remain intact.
- CI adds inventory and offline command tests. No production collection is triggered by the new quality checks.

## Phase 4B / 6B implementation
- Migrated nine additional extended collector families (506, 509, 510, 515, 516, 518–521), bringing the shared runner to 15 workflows. Both days and periods inputs are preserved. The exact original workflow text is unchanged except for the two runner commands in each file; market consent, optional astronomy dependencies, source-selection expressions, schedule, matrix, concurrency and environment flags remain intact.
- The preceding merge ported main's Osaka lazy-loading changes into the maintained frontend templates before regenerating bundles. Remaining ten collector workflows require individual review; specialized scripts and manual recovery are intentionally not forced into the common runner.

## Phase 3D / 8A implementation
- Added a separate Chromium/Playwright CI job with pinned direct test dependencies. It exercises the generated world entrypoint against the actual page markup with network blocked and missing DB configuration, plus the existing encyclopedia contract browser test using mocked responses and cache storage. The legacy browser contract test can use the Playwright-managed Chromium or a locally installed executable.
- The smoke test derives catalog size from current runtime data instead of historical fixed counts. It checks date synchronization, tab transitions, missing-configuration handling, and the mobile DOM. These are isolated browser tests, not a full production, persistence, network, visual-layout or real service-worker integration test. No production secrets or collection actions are used.

## Verification hardening batch (2026-12-08)
- Browser CI run 47985816152 failed during dependency installation because ubuntu-latest resolved to Ubuntu 26.04, unsupported by the pinned Playwright. Pin the browser job to ubuntu-24.04 and separate OS, Python dependency and Chromium install diagnostics; the browser test assertions remain intact.
- Extract duplicate bundle composition into scripts/bundle_common.py; the three existing entrypoints retain their CLI, output headers, placeholder order and generated bytes. Add composition edge-case tests and continue checking generated parity in CI.
- Add five Node VM tests for the existing service worker install/activate, cache isolation, bypass of individual encyclopedia items, offline fallback and stable navigation redirect. This is mocked service-worker contract coverage, not a real browser PWA test; sw.js itself is unchanged.
- Include the existing Osaka air adapter regression tests in static-and-core CI. No production data collection, settings, or runtime code changes.

## CI repair batch
- Push CI 47986308981 confirmed the Ubuntu pin fixed Chromium installation. The world smoke fixture still loaded only the diary pane although the app has three sibling panes; load all three from the actual markup, emulate outer view visibility in the isolated test and report initialization exceptions immediately.
- Core Osaka tests failed to import BeautifulSoup. Share the pinned version used by the existing Osaka workflow between core and browser test dependencies.
- Run encyclopedia regression independently when browser installation succeeded, even if the world smoke test failed, so one failure does not hide another. No runtime JS, DB, schedule or production settings changed.

## Browser fixture repair batch
- PR CI 47986735663 passed static/core tests, including Osaka and JMA; browser tests failed independently. The world smoke test used about:blank, which is not a valid base for relative URL construction. Navigate to a locally fulfilled HTTPS fixture instead; abort all other requests.
- The encyclopedia test expected all three items to be completed, but the real WX.01 status file is revision 5 / 作成中 (legacy manifest revision 2 / 作成済み). Compute the expected editorial counts from the actual WX.01 status and manifest plus two controlled synthetic fixtures. Preserve metadata-only checks, revision conflict rejection and offline fallback assertions. Use a routed HTTPS test page and block external requests.
- These changes correct test assumptions without editing actual articles, production runtime, or database settings. The next CI run must pass before dependent frontend refactoring.

## Cache regression repair and collection policy extraction
- PR CI 47987066556 passed world browser smoke and static/core checks. Encyclopedia cache assertion still concatenated a file URL with a relative path. Resolve the cache key with URL(), assert the cached identity, revision and article title, and wait for the final offline index count rather than an intermediate status. No runtime encyclopedia changes.
- Extracted the Daily World Log selection policy to nexus_collection_plan.py, retaining registry order, enabled-source gates, backfill allowlist and JST scheduled forecast hours. The caller retains its original early return for an empty enabled set and CLI validation behavior. Added seven offline regression cases; actual collection and schedules are unchanged.

## Style and quality gate consolidation
- Adopt pinned Ruff, Prettier and ESLint, with EditorConfig. First-party tracked Python, JavaScript and CSS are the formatting scope; generated browser entrypoints are regenerated, vendor code and HTML inline scripts are excluded. Python ASTs must match and JavaScript is checked for formatter stability/semantic equivalence. The paper.js member-chain needs two formatting passes; independent AST validation additionally permits only empty no-op statements in statement lists.
- Record existing naming exceptions, do not silently rename public identifiers or external field names. Enforce no new violations. Baseline is a debt inventory, not proof that every legacy identifier has been renamed.
- Add separate style and provider-regression jobs to the existing static/core and browser jobs. Provider fixtures run in isolated processes with the same pinned dependencies as the production collector tests. No collect or secret-dependent step is added. Historical browser test scripts and HTML inline script migration remain separately scoped.

### Naming cleanup and style migration results
- Isolated formatting run 47988564896 passed: 101 Python files, 29 JavaScript files, one CSS file; AST/formatter checks and 27 frontend tests passed. Three compatibility entrypoints regenerated.
- Resolved all 26 initial naming findings: 24 local-variable renames, one descriptive exception with backward-compatible alias, and one line-specific compatibility waiver for USGSIncomplete (preserves the exception name used in run logs). Empty baseline; no unapproved new naming findings accepted. Run the new style gate against this final commit to confirm.
- Temporary formatting bootstrap is excluded from the integration commit; permanent quality jobs remain read-only. Main, production settings, and data are unchanged.

## Ver.6.1 stability phase A
- Preserve previous app cache if encyclopedia migration fails instead of deleting it after a caught error. Rotate app cache identifier without changing the public release label or persistent study storage. No DB or provider changes.
- Add a quota-failure regression and a real Chromium Service Worker/Cache Storage test using synthetic app assets on localhost. Verify install, control, recovery from HTTP 503, and the stable entry redirect. This is not a full offline production app or iOS test.

## Ver.6.1 parallel UI integration
- Imported main a3f30a9's Command Center HTML, CSS and browser tests byte-for-byte. Preserve the eight visible module names and existing IDs; test four themes and four viewport widths.
- The previous push CI passed static/core, providers and browser tests. Naming check flagged the standard-library HTTP handler do_GET method; add a single scoped N802 exception for the required dispatch name rather than changing the naming baseline.

## Ver.6.1 stability phase B
- Prior integrated UI commit ed35d22 passed both push and PR quality gates. No UI markup or labels changed in this batch.
- Allow live requests even if opening Cache Storage fails, and return the recovery HTML if navigation cache reads fail offline. Generic encyclopedia assets can use retained caches after failed migration; application JS and individual verified items cannot use that fallback. Rotate the app cache identifier for the new worker. Three regression cases cover storage unavailable, read failure and retained resource retrieval. No IndexedDB, localStorage, DB or collector changes.

## Ver.6.1 stability phase C
- Imported latest main 1d0b868 UI and responsive tests unchanged in merge 74f126c. Previous PWA phase B passed push and PR CI.
- Cache static app files at the declared precache key rather than duplicating them for every query version. Network URLs are unchanged; encyclopedia resources and world icons retain exact revision keys. Add two regression tests. The change bounds app-shell entry growth only, not total browser storage.
- Add read-only legacy_inventory.py to report root-level historical artifact sizes and literal filename references. The scan is conservative; a reference does not prove active use and no reference does not prove safe deletion. No files removed, no UI or storage schema changes.

## Ver.6.1 stability phase D
- Previous phase C passed static/core, provider and browser tests; Ruff rejected legacy_inventory.py formatting. Normalize the flagged script and execute its read-only JSON inventory in CI. No legacy artifacts deleted.
- Import main 7c2ae9b CSS and HTML unchanged, preserving parallel UI changes.
- Make storage initialization single-flight for the page lifetime. Close a late IndexedDB connection after an open request was blocked, observe transaction failures alongside requests, verify every migrated value before any matching legacy key is removed, and reject writes when storage is faulted even if the optimistic value matches. Reject undefined serialization. Preserve DB name, keys, schema, recovery retention and export format.
- Add real Chromium IndexedDB regression on a routed fixture: migration, duplicate init, two queued writes, cross-tab conflict, rejected post-fault write, committed export and reload. No UI, production DB or live user data touched.

## Ver.6.1 architecture consolidation phase E1
- Introduce a Python canonical metric catalog reader/validator shared by browser projection and adapter contract tests. All existing 700 entries stay unchanged; the original daily weather field declarations are checked against canonical units. Candidate sources are not proof of live observations; further provider/location reconciliation remains open.
- Extract legacy daily adapter dispatch into a pure dependency-injected module; preserve all modes and collection windows. Fix the pending service worker test formatting without changing assertions.

## Ver.6.1 architecture consolidation phase E2
- Extract Osaka representative selection and record filter encoding from the world template into a pure module; preserve selection priority, counts, compatibility entrypoint and UI. Add two offline regression cases.

## Ver.6.1 phase E3 / integration preparation
- All 25 collection workflows now use the shared allowlisted runner; preserve existing YAML schedules, gates, environment, test commands and adapter arguments. Offline inventory and provider/core/browser tests passed at 5659011. Live production collection still requires verification.
- Fix the remaining Python formatting and simplify test setup; preserve all assertions. Import latest main encyclopedia validation note without modification. No changes to UI, metric IDs, schemas or release label.

## Ver.6.2 data integrity ownership
- Consolidate parameter and authenticity management into the existing architecture and quality work. See docs/DATA_INTEGRITY.md. Reuse the canonical catalog; no competing metric master.
