# Phase 2: CI and startup performance observations (2026-12-08)

Base: 0b008deddd2a2f1f81e83ab48f654f131a5cc8b8.

## Actual CI sample

PR #226 quality gate run 48032467718:
browser 119 s (Chromium install 38 s, memory/voice 34 s, encyclopedia 18 s, world view 13 s, other 16 s);
static/core 29 s; provider 28 s; style 10 s (failed early, not a successful-run benchmark).
These are individual job wall times, not total run time; runner queue time is separate.

For head 8f082ca7f1bf3848b15ba437629c8a3fd223537d, the two quality workflows ran for both push and pull_request (four workflow runs).
Push checks use the branch checkout while PR checks may use the synthetic merge checkout. They must not cancel each other.
The change cancels superseded runs only within the same workflow, event and PR or branch. Manual runs remain separate by run ID. No test is removed; no production collector workflow is changed.
Expected benefit: reduce redundant work after rapid successive commits. No measured reduction yet, and same-commit push/PR duplication remains.

## Startup and memory

At the base commit the entry HTML declares 11 local deferred script tags totaling 1,449,843 uncompressed bytes, including world500.js (412,156), world500-catalog.js (286,517), portal4.js (250,206), memory.js (176,718). These are declarations, not measured transfer, parse time or JS heap.
Next: profile actual local startup, module navigation, repeated world chart redraw, memory/voice teardown and offline revisit with representative fixtures; keep cold/warm runs separate. Only defer modules once dependencies and startup behavior are verified. Do not change the PWA cache or storage migration before browser verification.

## Acceptance and rollback

Verify latest PR quality gate and audit workflow; check rapid consecutive pushes to the same PR cancel older checks without canceling the latest PR or another PR. Actual cancellation behavior must be observed on GitHub, not inferred from YAML alone. Revert the change if a required check is canceled incorrectly. No database or user-state changes.

## Integration validation (2026-12-08)

The integration branch now includes main 57a707b43714a4a4323c3efabae75c3a8c60744f. All latest quality steps are retained. For a bounded cancellation experiment, submit this documentation/comment-only follow-up while prior PR runs 48042482585 and 48042482568 and push runs 48042465666 and 48042465808 are queued or running. Inspect both revisions and event types; a completed older run is not evidence of cancellation. The experiment result will be recorded in integration ledger #249. No actual cancellation or speedup is claimed here.
