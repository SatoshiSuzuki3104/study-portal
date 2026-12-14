# EXP-α state owner storage contract

The note-state-storage module adapts an explicitly approved field inside the
existing account state, without creating an IndexedDB key or changing schema.
The owner supplies readState(scope) and compareAndSwapState(scope, expected,
replacement). The latter must atomically compare the entire current account
state, commit through the existing state owner, verify durability and return
true only on confirmed success. A note revision check alone is insufficient:
a concurrent qualification or diary write must never be overwritten.
No production field name is selected here. Scope is checked before and after
async operations. The owner still must handle state normalization, cloud
merge, account transition, existing stamps and backup/restore semantics.
The isolated browser test uses actual unmodified storage.js on a mocked
HTTPS origin, a synthetic account key and fixtureNotes only in test data.
It verifies persistence across reload, idempotency, stale revision rejection,
unrelated field preservation and scope rejection. It does NOT model cloud
sync, actual application state mutation, or prove production atomicity.
Run python tests/browser/test_exp_alpha_storage.py in the existing browser
environment. Shared CI registration and approved production wiring remain.
