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
