# Catalog performance history

The history CLI is an offline analysis step. It does not schedule measurements,
download artifacts, or retain them automatically.

Input: JSON array. Each record wraps the exact gate.json report from one run attempt
in run metadata: runId, attempt, artifactId (positive integers), baselineSha and
candidateSha (40 hex characters), protocol (versioned measurement configuration),
measuredAt (ISO 8601 with offset), and gate (the original parsed report).

Run: `python scripts/catalog_performance_history.py history.json > report.json`

The output separates baseline revisions, protocol versions, and viewport widths.
Paired relative timing changes are descriptive; different runners and sequential
measurement order can affect timings. A zero baseline produces null, not infinity.
Failed DOM gates remain visible; invalid reports count but never become time-series
points. Duplicate identical run attempts are deduplicated and conflicts rejected.

Before persistent operation, verify metadata against GitHub, archive raw benchmark
and gate reports with checksums and retention policy, and define access controls.
Use a stable reference revision for a comparable long-term series. Do not concatenate
unmatched conditions or treat a measurement from a validation branch as production.

## Local persistence trial

Import: `python scripts/catalog_performance_archive.py history.sqlite3 --import-json history.json`

Read and summarize: `python scripts/catalog_performance_archive.py history.sqlite3`

Each run attempt is stored with a canonical JSON SHA-256. Exact duplicates are
idempotent; conflicting batches roll back. The reader verifies checksums and keys.
This is a local SQLite trial, not a deployed store. Checksums detect corruption,
not deliberate changes by a writer who can also replace checksums. Raw benchmark
artifacts and GitHub provenance still need independent verification and backup.

## Paired CI evidence

The existing catalog benchmark workflow now measures the PR base revision and the
actual checked-out candidate on the same runner, using the candidate's identical
benchmark script and browser requirements for both. Manual runs require a full
reference SHA. Candidate SHA can be a PR merge-test commit, not the branch head.
The gate requires zero unrelated DOM mutations and retains timing as a warning.
A failing gate remains a failing job; raw evidence and a valid failure record
are still uploaded where possible.

The first artifact contains both raw reports, exact checked-out SHAs, protocol
hash, gate result, and SHA-256 checksums. Its real upload artifact ID is then
recorded in a separate per-run SQLite archive and JSON summary; the archive
checks idempotency and checksum-verified reading. Artifact names include the run
attempt and retention is seven days. This does not aggregate across runs,
provide durable long-term storage, or independently attest GitHub provenance.
The measurements are isolated fixtures, not production performance.
