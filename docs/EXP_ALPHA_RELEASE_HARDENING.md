# EXP-alpha release hardening

Main aeaf91de77dc1f57aedbb368945c1c378e5b5f2f inspected. The note snapshot
merge now rejects version rollback, missing existing note IDs, lower note
revision, changed content at the same revision, and reuse of the previous
operation ID on a higher revision. Explicit conflict resolution remains
the state owner's responsibility. No deletion or migration is inferred.
Learning bridge refresh failures clear both search and review projections;
subsequent success rebuilds the index. Review metadata is whitelisted so
that a review adapter cannot replace the source kind, ID or title.
These are independent hardening changes, not production integration.
Tests are synthetic, and host access control still applies.
