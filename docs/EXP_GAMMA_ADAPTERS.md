# EXP-γ Phase I checkpoint and capacity-audit adapter

> PR #383 の独立開発時点の記録です。統合後の実装は [8d3b18d0](https://github.com/SatoshiSuzuki3104/study-portal/commit/8d3b18d0) とその後の変更を参照してください。本番での受入確認は別途必要です。

## EX04
Explicit versioned checkpoint JSON export/import; no automatic writes. Validate the
current trusted account scope and currently visible stable OJT reference on both
operations. A differing current checkpoint is a conflict, not an overwrite.
Identical imports are idempotent. The 4096-character bound is for the compact
checkpoint, not a general backup format. This is not authentication, encryption,
a signature, a browser download UI, or persistent storage. Never use a secret as
scope. Import does not mark any existing OJT record completed. The existing
authenticated caller must supply the scope and rows; UI and portalDB integration
remain subject to review. No workplace data is collected.

## EX09
The existing scripts/compare_storage_snapshots.cjs validates SQL snapshots. The
new adapter projects its output into displayable measurement objects, rechecks
table counts, component deltas, totals and elapsed period, and never executes SQL.
The Node regression invokes the existing CLI on clearly synthetic fixtures.
The caller must independently verify project identity, access, and report
provenance; the adapter's authorized flag is not authentication. Never commit
production exports or use the physical table bytes as Supabase billing usage.
No live DB, network, persistence, or new timers. Current billing usage and
forecast explicitly remain unavailable. The CLI does not expose the absolute
database size in its output, so this adapter reports only the database delta.
Other monitor sources and UI still need approved connectors.

## EX10
Reviewed EXP-α #381 docs/EXP_ALPHA_CONTRACT.md (head f107310) and EXP-β #382
docs/EXP_BETA_FOUNDATION.md (head 8f70d99). Adopt the proposed homeSummary
featureId/state/count/asOf inputs only after coordinator review; add localized
text and existing resolved routes at the UI boundary. EX08 summary uses total
from existing authorized recall selection; EX01 search uses the same index
instance and existing ID resolver. EX02/05/06 summaries must not invoke analysis
or expose private content. No shared files modified; no home code yet.

## Tests and rollback
node --test tests/frontend/exp-gamma-adapters.test.cjs. Synthetic only. No actual
account or device test yet. This draft does not add any startup import. Before
merge, close draft if rejected; after merge, review a targeted revert.
