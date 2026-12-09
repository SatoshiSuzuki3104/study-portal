# EXP-alpha whole-snapshot cloud merge proposal

Main aeaf91de77dc1f57aedbb368945c1c378e5b5f2f cloud.js merge() recursively
merges plain objects and resolves leaf conflicts independently. The research
note snapshot has coupled version, note revision, operation ID and content.
Recursive merging can produce an invalid combination. The new pure decision
function validates all three snapshots in the same scope and treats the
entire note field as indivisible. Identical edits or a single changed side
can be selected; concurrent changes require explicit whole-field resolution.
A missing field with an existing base is a conflict, not an implied deletion.
Malformed or cross-scope snapshots throw; no fallback silently drops data.
The state owner must preserve both originals for conflict recovery, validate
the selected snapshot, and commit through approved durable full-state CAS.
No automatic disjoint-note merge, deletion, production field name, cloud
hook, or storage migration is added. The approved opaque account identity,
legacy client policy and backup/history deletion semantics remain decisions
for the integration coordinator. Existing cloud.js and storage.js are not
modified. Tests use synthetic snapshots, not actual cloud traffic.
