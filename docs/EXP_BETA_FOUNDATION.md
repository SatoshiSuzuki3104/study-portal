# EXP-β independent foundation (spec v1.1)

Base: f7a23b905a099576057eb732413985591fe51978. Draft only; no production connection or schema changes.

## Reuse and ownership
- EX02: DISCOVERY nexus-discovery.js analyzeExports is currently private to its IIFE. Do not copy the calculation. Coordinator should extract/export it without changing CSV behavior; adapt its prior range result to discoveryRange(rows, spec, start, end, asOf) returning {candidate}. Foundation gates daily observations before dispatch. At least 7 prior complete days, at most 30; range excursion is exploratory, not a warning. Existing observation-dashboard.js dailyTrend supplies descriptive slope, not a significance test. Official normal comparison accepts explicitly reviewed compatible normal only; source-specific validation is mandatory. No universal thresholds or p-values. All 700 metrics remain unsupported until their mapping/quality is reviewed; this draft claims zero production-supported series.
- EX06: reuse observation-dashboard factory pairedDays and pairRegression. Same location, day boundary, daily frequency and complete dates; separate metric-specific units permitted (not convertible to each other). Cross-science topics, approved catalog IDs, source links, analysis UI and existing owner-gated AI connection are pending. No autonomous AI. Explicit invocation only. No analysis for invalid input, no causal claim.
- EX05: use diary418.js existing date and diary state, confirmed activity and existing observation/news repositories through owner-checked adapters. Return references only, never write diary or learning. Date is JST; publication, acquisition and revision separate. UI must distinguish later information. Async caller must compare request generation, scope and date immediately before rendering; clear references on account switch. Past-year lookup, duplicate revision selection and source-specific adapters pending.

## Proposed EXP-α contract
Explicit save action passes featureId EX06, stable requestId for idempotence, title, question, hypothesis, references (metricId, sourceId, locationId, unit, type, period, dayBoundary, aggregation, quality, origin, revision), analysis version, result, uncertainty and owner scope through the existing owner-authorized research-note adapter. EXP-α owns persistence and returns acknowledged stable note ID or failure. No auto-save, no new storage key, no raw series duplication. This is a proposal, not a connected API.

## Proposed EXP-γ contract
homeSummary provides featureId, state, count (null when unavailable), asOf. Integration adds localized short text and existing resolved navigation; no private content, no independent DB access, no implicit execution. Caller must enforce current owner and cache invalidation; suppress unintegrated features. No new API or polling.

## Integration / validation
Three independent logical foundations only, one draft PR to minimize CI churn. Coordinator connects lazy-loaded UI: 06 below date, 07 below charts and AI, 05 above diary. Preserve 8 modules, DISCOVERY, 700 metrics, catalog, PWA, diary mic. No common file edits yet. Existing quality gate discovers tests/frontend/*.test.cjs. Synthetic cases only; real DB, browser, performance, formatter and official CI not verified at authoring. Review adapter contracts, actual data mappings, date races, four themes, mobile/WebKit, regression and latest main before release. Rollback before merge: leave draft closed if rejected; after merge revert focused commit via reviewed PR. No production migration.

## Second batch
- Existing dashboard source is executed directly in the Node VM test: descriptive slope +1/day, inverse correlation -1, constant-series rejection, invalid pair alignment. Fixtures are synthetic, not observations.
- Strict JST/UTC midnight correspondence, revision no later than acquisition, unknown missingness represented as null on invalid input, duplicate saved references rejected. Snapshot guard invalidates prior date/account reads; UI must call invalidate on changes, and recheck scope/date immediately before render. No production adapters or UI changes.
- Initial CI: 3/4 jobs successful; Prettier flagged the two new JS files. Formatting repaired by hand; pinned formatter still needs latest CI confirmation.
