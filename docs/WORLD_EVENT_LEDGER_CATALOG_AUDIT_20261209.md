# Event ledger coverage

Extend the isolated Chromium catalogue audit for every event card at
390 and 1200 pixels. Exercise the production collectEvents, formatEventValue,
clockSeries and draw functions. The test fixture copies the exact production
ledger row-rendering loop into a local test-only helper; the generated bundle
on disk is not edited. The surrounding selection and fetch UI is not exercised
by this test. Check latest revisions, exclusion of missing/partial/not-applicable
records, real zero retention, date grouping, raw-value text, JST clock plot
gaps and the 20-date pagination boundary. Synthetic records are not scientific
observations and the mock source is not a claim of actual provenance.

First CI pending. No application, database, API, cache or workflow changes.
