# EXP-γ atomic checkpoint merge candidate

Base: aeaf91de77dc1f57aedbb368945c1c378e5b5f2f.
The existing cloud.js recursive merge is not suitable for checkpoint
revision, answers and completion as separate fields. The candidate
mergeCheckpoint(base, local, remote, context, id) selects a whole validated
record only. It accepts identical snapshots or a single changed side with
monotonic progress. Divergence, deletion, rollback, malformed data and
foreign scope are conflicts. It never resolves concurrent divergent
changes automatically, or writes anything. Null means explicitly absent;
undefined is invalid. The caller must validate account authority and
treat the checkpoint as an atomic conflict unit.

Before: recursive field-level merge of an ordinary object.
After (candidate): select one full snapshot or require conflict review.
The shared cloud.js is unchanged. The state owner must approve the exact
field, serialized compare-and-set, backup/restore policy and whole-record
conflict UI before integrating. No actual sync, schema, key, or new API.
The independent test uses synthetic snapshots only. Rollback: revert the
focused candidate commit; no data migration.
