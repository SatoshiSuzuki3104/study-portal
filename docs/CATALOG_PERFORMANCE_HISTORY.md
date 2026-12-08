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
