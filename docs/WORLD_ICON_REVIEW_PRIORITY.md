# Integrated icon review queue

Dependency: integrate #254 (enclosed alpha) and #301 (style comparison) before running the complete command. The pure queue tests do not require those PRs. No shared workflow is changed.

```sh
python scripts/world_icon_review_priority.py --catalog world500_catalog.json --source assets/world-icons --output /tmp/nexus-priority.json
```

Optionally pass --prior-review with the existing revision-bound CSV ledger. All audits run against a temporary copy of the same source bytes; source and snapshot hashes are compared again after the run. Inventory, structural integrity, category and SHA-256 mismatches stop the run. The output is new, external to the source directory, and does not replace the manual ledger.

Group related flags into transparency, framing, detail and palette; multiple flags in one family count once. Priority 1 = manual revise, 2 = pending review with at least two flagged families, 3 = pending review with one family, 4 = remaining entries (including reviewed passes and pending entries with no flags). Within each priority, sort by descending number of flagged families then ID. A matching human pass is respected, but automated reasons remain visible. No unflagged image is automatically approved. Potential lossless savings are separate from visual priority. Priority is triage, not a validated defect probability or scientific correctness score. Full human review is still necessary. This is an offline maintenance report, not a production UI or additional asset payload. Issue #249 governs integration.
