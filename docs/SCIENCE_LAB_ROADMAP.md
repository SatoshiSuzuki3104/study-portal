# NEXUS Science Lab — feature roadmap

Goal: make NEXUS a personal scientific research platform while retaining the existing observation and study workflows. These ten work packages are intended features, not claims of deployed functionality.

| ID | Feature | First deliverable | Dependencies / acceptance |
|---|---|---|---|
| LAB-01 | Correlation explorer | Aligned Pearson correlation, sample counts, selectable variables | Same target intervals; quality-screened samples; minimum sample threshold; no causal conclusion |
| LAB-02 | Cause/hypothesis explorer | Curated physical links plus evidence and counterexamples | LAB-01, domain review; hypotheses distinctly labeled; no fabricated source emissions |
| LAB-03 | Osaka environmental map | Station markers, selectable metric, timestamp and quality | Verified station coordinates and provider permissions; no invented points; interpolation off by default |
| LAB-04 | Time machine | Date/time slider across saved observation layers | LAB-03, bounded queries; missing intervals shown; replay stored data, not current forecasts |
| LAB-05 | Forecast scorecard | Bias, MAE, RMSE, lead-time buckets | Archived forecasts, verified issue/run timestamps, explicit spatial mapping, consistent units and aggregation; unknown times excluded |
| LAB-06 | Event detection | Historical baseline and robust anomaly flags | LAB-01/LAB-09; no future leakage, no assumption of causality; no emergency-warning claims |
| LAB-07 | Learning connections | Reviewed metric-to-topic and past-exam references | Existing encyclopedia and study catalog; no fabricated question numbers |
| LAB-08 | Virtual experiments | Educational Gaussian plume, then heat/flow/circuit models | Explicit assumptions and units; tested limiting cases; simulated output never stored as OBS |
| LAB-09 | Data quality and provenance | Valid/missing counts, source timestamps, raw evidence and freshness | Expected coverage separate from supplied rows; unknown metadata remains unknown |
| LAB-10 | Provider plugin framework | Adapter contracts, source inventory and scheduling policy | Existing collector registry; retain flags, source IDs, rate limits, attribution, and production schedules pending reviewed migration |

## Delivery sequence
1. Independent pure math core and synthetic tests (this PR): LAB-01, LAB-05, LAB-06, LAB-08, LAB-09 calculations only.
2. Read-only adapter from stored observations to explicit interval samples; verify source conventions and eligibility. Add a separate research view with fixture-backed UI and tests.
3. Integrate LAB-01/05/06/09 charts and scorecards; store historical forecast snapshots only after reviewed schema/storage planning.
4. Add station map and time replay with verified metadata, bounded series and explicit missing states.
5. Add reviewed hypothesis graph, learning links, experiment UI and source plugin migration, keeping core collection work coordinated with PR #1.

## Data contract
Each sample has offset-aware start/end timestamps, finite numeric value (or null), and quality='valid' only after caller validation. Correlation matches exact intervals; different variables can have different units. Forecast verification requires matching metric/unit/aggregation, explicit observation-to-grid mapping, and modelRunAt plus issuedAt no later than target start. Select one forecast snapshot per interval in the caller; duplicates are rejected. Lead windows are [min,max) hours from model initialization to interval start. The quality function measures supplied rows, not actual expected coverage. Anomaly baseline uses only intervals ending before or at target start; callers must supply a consistent single series and appropriate baseline. Gaussian plume is a steady-state teaching model with dispersion widths supplied externally, not an operational model. Existing historical records with unknown issuance time do not become validated forecasts.

## Release gates
No changes to production schema, source IDs, credentials, or collection schedules in this PR. All current feature screens remain unchanged. Require generated-source parity where applicable, Node tests, browser integration for any UI, and real provider checks before claims of operational accuracy. Track data-transfer cost, query duration and missingness before increasing collection. Separate PRs; no merging against failing CI. Close unmerged PRs or revert specific merged changes to roll back.

## Progress
- Pure calculation module and eight synthetic regression tests: proposed.
- Data integration, real datasets, UI, archive, GIS, qualification links and provider rollout: not implemented by this PR.

## Integration recovery (2026-12-10)

Do not merge this draft as a second general analysis engine. Reuse the existing daily input/engine/registry (#302/#313/#317) and existing world graph analysis for compatible daily correlation/coverage; the old interval-specific checks remain historical evidence pending scope review. The current `nexus-ai/forecast-verification.cjs` already checks same-location, same-interval UTC pairs, provenance and observation availability; its signed error is observation minus forecast, whereas this draft's aggregate bias is forecast minus observation. Do not combine them without an explicit sign conversion and time/location contract. Forecast lead buckets and explicit station/grid mapping, past-only MAD anomaly detection, and the educational plume remain recovery candidates, not deployed features. The MAD calculation now refuses unrepresentable intermediate differences and uses an overflow-safe even median. No UI, provider, or storage change. Retain draft until the shared integration owner agrees the non-overlapping scope and all gates pass.
