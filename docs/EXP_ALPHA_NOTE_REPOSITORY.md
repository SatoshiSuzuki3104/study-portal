# EX03 repository adapter, v1.1

The host supplies read(scope), compareAndSwap(scope, expectedVersion, next), and activeScope().
Read returns null only when no snapshot exists. The compare-and-swap must atomically verify
the revision and persist the snapshot, returning true only after durable success. A conflict
returns false; an IO failure throws. The host must enforce account isolation across switches.
The repository is not yet connected to portalDB, and no new database or storage key is created.
Restore only adds missing notes within the same account and rejects divergent IDs before writing.
No overwrite or deletion is performed. Production adapter, account-transition race tests,
backup file UI, deletion confirmation, and IndexedDB integration remain pending.
The tests use a synthetic memory adapter, not the actual browser database.
