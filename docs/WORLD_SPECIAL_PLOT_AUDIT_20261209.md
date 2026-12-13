# Specialized numeric chart audit

Extend the existing isolated fixture renderer audit after PR #412.
Every index, conversion, stacked and direction-frequency card is tested
at 390 and 1200 pixels. Verify reference-date normalization, raw-value
retention, gas-growth conversion factors, stack eligibility, polygon
counts, rose-frequency spokes, unit labels and finite SVG geometry.

The rose fixture tests one selected series per card, not all source
series. Event ledgers remain excluded and require a separate audit.
Synthetic fixture values are not production observations. Report
special-plot-coverage.json uses the existing artifact directory.
No application code, DB, API, cache key, or workflow definition changes.
First formal CI execution is pending.
