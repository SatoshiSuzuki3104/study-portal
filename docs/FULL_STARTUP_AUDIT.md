# Full-entry startup audit

Actual entry HTML, script assets and IndexedDB initialization in isolated Chromium
with fresh storage and same-context reloads at 1200/390 px.
All requests are intercepted; only permitted static files under the repository
directory are served. External and non-GET requests are blocked. No production
account, data, credentials or collection job. Service workers and HTTP cache
are intentionally disabled: application startup, not PWA install or actual
internet performance.

The ready observation occurs after load and requires the startup overlay hidden,
IndexedDB ready, no storage fault, qualification selected and main interactive.
It is an observed upper bound, not the exact first-interaction timestamp.
Report navigation timings, observed ready time, fulfilled local asset and script
payload bytes, blocked counts and page errors. Require zero deferred world,
encyclopedia and memory requests in qualification mode. Two pairs per width
by default: eight starts, fresh context per pair. No timing pass threshold.
Samples are not real devices or a production SLA.

Run: `python tests/browser/audit_full_startup.py --output full-startup-audit.json`

Targeted CI runs only on audit/workflow changes or manual dispatch.
Existing quality, PWA and lifecycle checks remain intact. No app code changes.
Rollback: revert the audit PR.
