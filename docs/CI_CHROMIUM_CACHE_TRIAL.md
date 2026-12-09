# Chromium dependency cache trial

Only the shared quality workflow's browser-regression job is changed. The exact
cache key includes Ubuntu 24.04, runner architecture, and the browser/core
requirements hashes. No restore-key fallback, credential or application data
is stored. PR cache isolation follows GitHub Actions' branch scope.

The existing Playwright install --with-deps command always runs: system
dependencies, the expected browser revision and all existing browser tests are
not skipped. All four shared quality jobs and their existing conditions remain.
A cache miss is a normal installation. The cache is an optimization, not proof
of browser integrity or a replacement for the installer.

Initial observation: #384 run 48284815751 browser job 148236538093,
Chromium installation log-to-next-step interval 38.005 seconds; Python
test-dependency installation interval 6.715 seconds. These are single-run
observations, not guaranteed time savings.

The new step records cache-hit state and installer elapsed seconds in the
job log and summary. Compare cold and warm runs of the same revision, including
cache restore/save overhead and runner variation, before claiming improvement.
Do not broaden caching to other workflows unless the measured benefit warrants it.
Rollback: revert this PR. No production app, database, or collection changes.
