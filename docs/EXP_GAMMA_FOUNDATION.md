# EXP-γ Phase I independent foundation (v1.1)

> PR #383 の独立開発時点の記録です。統合後の実装は [8d3b18d0](https://github.com/SatoshiSuzuki3104/study-portal/commit/8d3b18d0) とその後の変更を参照してください。本番での受入確認は別途必要です。

Base: f7a23b905a099576057eb732413985591fe51978. Owner-approved scope: EX04, EX09, EX10. This draft is not connected to production.

## EX04
Four fictional cases extend the existing stable OJT references, not a new project ledger:
w:ojt-trouble-03, -04, -11, -01 (verified against PRACTICE_TROUBLES order and ojt408LegacyExercise).
The caller supplies workRows() after the existing account/visibility gate. startAttempt validates ID and title.
Three stages reveal evidence sequentially; an unsafe first decision is a critical safety error, never compensated by other scores. Alternative decisions receive credit; completion is explicit and does not mean aptitude or a pass.
Attempt JSON version 1 is a minimal in-memory resume/export contract; the trusted caller supplies account scope. It is not authentication, persistence or sync. No free text or workplace data is collected. Existing workChoose/ojt408Judgment and project ledger remain unchanged. Actual UI, explicit export/import and existing safe persistence adapter require coordinator review. Official standards/version verification is outstanding; no claim of statutory compliance or operational instructions is made.

## EX09
normalizeMeasurement distinguishes zero, estimated, measured, stale, invalid, unavailable and error. Scope supplied by the authenticated adapter must be validated by that adapter; it is not proof of authorization. Only use sanitized origin/basis/environment labels, never URLs containing secrets.
readBrowserStorage invokes StorageManager.estimate once on explicit request; both quota and usage are estimates, not Supabase values. No network, timer, persistence, SQL or privilege changes.
Existing sources to adapt: world_backend/storage_capacity_audit.sql and scripts/compare_storage_snapshots.cjs for physical PostgreSQL sizes; scripts/catalog_performance_history.py for paired performance; CI/observation/backup audit evidence via approved read-only paths. Reuse their validated output; do not rerun SQL from the browser or interpret physical size as billed usage. These source adapters and UI remain pending.
Forecast requires >=3 compatible measured points, explicit same-basis measured limit, >=1 day span, latest fresh measurement, strictly increasing times, nondecreasing usage. It is endpoint linear extrapolation, not a statistical confidence interval. Zero growth yields null ETA; shrinking/duplicate/incompatible histories are rejected. Real billing quotas and period resets must be separately validated, not assumed. No production samples in tests.

## EX10 proposal (not an implementation)
Use only the shared v1.1 summary contract: feature ID, status, count, short text, as-of, existing route, access scope. EX08/EX01 from EXP-α; EX02/EX06/EX05 from EXP-β; existing EX04 from EXP-γ. Integration owner finalizes names and route resolver. Missing/unavailable/unauthorized providers render unavailable; never auto-initialize modules, call AI, or copy personal records. Keep Academy as default and the eight modules plus DISCOVERY intact. Mobile header #375 and common search/home connection require coordinator approval. No common files modified.

## Verification and rollback
Dedicated fixture test: node --test tests/frontend/exp-gamma-foundation.test.cjs. Existing formal CI and browser regression remain required. All example values are synthetic. No live performance, compressed transfer, production data, real-device or official standard verification yet. This PR is draft: no UI or startup load path. Rollback before merge: close this draft; after authorized merge: revert its commit in a new reviewed PR.
