# EXP-α relationship diagram and reference picker

The knowledge panel renders a static SVG for up to 12 related records. The
adjacent native button list remains the accessible navigation and evidence
surface. Edges represent inferred common keywords, not causal relations.
The note mount accepts optional findReferences(query), a synchronous trusted
host search returning authorized reference metadata, capped at 20 results.
The panel also exposes addReference(ref) for explicitly authorized host actions.
The host must validate access and graph/AI source provenance before invoking it.
The note validator checks scope, kind, id and metadata; duplicate stable
kind/id/scope is rejected. Unlinking requires confirmation and removes only
the note association on explicit save, never the underlying source.
No new global UI, dependency, remote request, database key or history write.
Dedicated tests are synthetic; actual browser and host wiring remain pending.
