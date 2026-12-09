# Detail card layout coverage

Extend the existing isolated Chromium smoke test, without production code or
extra workflow changes. The previous category audit is retained. In detail
mode, compare actual mounted card IDs with makeCards() for every supported
category, verify complete and unique metric assignment, and check every
card shell at three viewport widths and both layout modes. Open collapsed
unavailable-card containers for the geometry checks.

The audit reports measured coverage in detail-layout-coverage.json, using
the existing artifact directory. No additional screenshots are generated.
Expected scale at the current catalog is about 260 cards × 6 layout
conditions; the test derives exact counts instead of hard-coding them.

Scope: real browser DOM card shells, title, controls, status, action
buttons, visibility and horizontal overflow under mocked data. It does not
certify every populated plot, every theme, actual devices or production
database records. First CI execution is pending. No application JS,
database, service-worker cache version or API settings are changed.
