# EXP-γ: persistence boundary and existing device health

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
