# EXP-γ: persistence boundary and existing device health

> PR #383 の独立開発時点の記録です。統合後の実装は [8d3b18d0](https://github.com/SatoshiSuzuki3104/study-portal/commit/8d3b18d0) とその後の変更を参照してください。本番での受入確認は別途必要です。

The existing storage.js portalDB.stats() exposes device-wide approximate
UTF-16 key/value byte counts, pending writes, recovery and legacy counts,
readiness and a fault message. The EX09 adapter exposes only numeric
aggregates when the host explicitly authorizes device-wide diagnostics.
It never returns fault text, keys, account records or credentials. The
optional UI runs only on explicit click, and distinguishes the estimate
from browser quota, physical PostgreSQL bytes and provider billing.
Do not call portalDB.init(), put(), exportAll() or recovery() here.

EX04 prepareCheckpointSave is an immutable proposal, not a database
operation. It validates the stable OJT reference, trusted scope, explicit
confirmation and expected revision. Divergent answers and rollback of
progress are conflicts; identical content is unchanged. A completed
attempt cannot be modified. A new attempt requires a distinct host-owned
attempt identity or explicit conflict resolution. No saved record is
changed by this module.

The coordinator must approve the existing account-state field, backup
format compatibility, and serialized compare-and-set implementation before
wiring storage. Existing portalDB.put/flush/verify apply to whole state;
do not overwrite an account snapshot independently of existing state
management. Do not claim durable success until confirmed by that owner.
No new key, database, migration, API or actual persistence in this PR.

Dedicated tests use synthetic stats and records. Existing account storage
and production integration remain unverified. Rollback: revert only this
focused change after integration review.

Browser integration fixture: load the unmodified existing storage.js on the
isolated fixture origin, initialize IndexedDB, write only a synthetic legacy
state key, flush and verify, then read actual device stats through EX09.
No production origin, production key contents or real account data are
accessed. UI displays all six aggregate fields, never the state contents.
A denied device-diagnostics context hides the control. EX04 revision tests
also cover completed-state immutability. These are not production saves.

## Host repository bridge

createCheckpointBridge(getContext, repository) accepts only an approved
host-owned repository. Explicit load/save calls read the current record;
save validates the expected revision and progress before calling commit.
A stored response must echo the exact validated revision and record.
An unknown acknowledgement is not success; reload explicitly. Invalidate
on account/date/navigation changes; stale results are suppressed, not
rolled back. The repository must recheck authority and revision atomically
at commit, serialize with all existing state writes, and acknowledge
only after durable verification. No new production state key or field
is selected here. Only one bridge operation can run concurrently.

The browser fixture adds a synthetic checkpoint field to its isolated
legacy state and uses unmodified portalDB put/flush/verify. It tests
first save, progress update, reload, revision rejection and preservation
of an unrelated field. This fixture is not the production repository.
The actual shared account-state adapter and UI buttons remain pending
coordinator approval. No new production storage or API.

## Optional independent UI controls

A trusted host can explicitly supply checkpointPersistenceAllowed=true and
checkpointRepository. Only then the independent EX04 mount exposes explicit
save and resume controls. The bridge is mount-owned; no automatic read or
write on rendering. Revision zero is used for new attempts; saved records
must be resumed first to update their known revision. The UI does not
overwrite an active attempt on resume, hides controls on permission loss,
and ignores stale results on navigation. JSON export remains available
when idle. A conflict or uncertain acknowledgement requires a fresh read,
not automatic retry or deletion. This is not a production authorization
mechanism: the approved repository must enforce authority and atomicity.
The isolated browser fixture tests these controls with real portalDB.
