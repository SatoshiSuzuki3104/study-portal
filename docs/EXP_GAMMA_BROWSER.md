# EXP-γ isolated browser gate

Run `python tests/browser/test_exp_gamma.py` with the existing pinned
Playwright requirements and Chromium/WebKit installed. The dedicated
path-filtered PR workflow follows the existing Discovery pattern; no
shared workflow is modified. Requests are intercepted, only fixture HTML
and checked-in module sources are served, and no production API or DB
is contacted. No new application dependency. Supplied measurements and
identity are synthetic. It tests all three independent mounts, four
viewport widths, navigation, account switching and browser exceptions.
It does not validate production CSS/themes, real device performance,
authentication, PWA cache or shared screen integration. Dedicated CI
consumes runner time; coordinator may consolidate after integration.
Rollback: remove this dedicated gate via a reviewed revert only.

Expanded coverage: explicit checkpoint restore across remount, all three
decision stages and completion with an incorrect reporting answer, a
synthetic verified-billing quota and native accessible usage meter,
and authorized EX08 detail navigation. All fixture data remain synthetic.
A separate Node test checks late storage results when the caller mutates
the same context object. This is not a production billing measurement.

## Warm independent mount measurement

The existing isolated browser gate now measures EX04, EX09 and EX10 at
390 px, with five warm-up iterations and 40 timed iterations per feature
and browser. It times the synchronous mount plus a forced layout read
with performance.now(), using already imported modules and synthetic
context. The gate logs nearest-rank p50, p95 and maximum in milliseconds
and rejects missing or nonfinite samples. Timing thresholds are not yet
enforced: timer resolution and shared CI runners can distort results.
This is a baseline for future like-for-like comparisons, not a claim
about production startup, search, paint, real-device or network latency.
No extra workflow, dependency or production code is added.
