# Observation statistics dashboard

Dedicated stacked PR initially based on 4947797169fda65718f177a1fb03b95379849277, then incorporated a78cd90c1646740d5fff76bd057a10b70eaee086 (CI OS and build helper fixes). Main at inspection: 241ef6f68f2e0abd17a3c00a042529610951d95f.

- All supported catalog items have a chart slot. Explicit physical families share charts only within matching category, unit and period; remaining items have conservative individual slots. Unsupported and textual observations are not fabricated. Global data type, period and category filters, per-card sampled location discovery/manual location ID; selection refreshes without a second click.
- Fixed default ranges for curated charts; unconfigured quantities freeze their first valid range for the session. Per-chart editable bounds, reset and auto scale; fixed overflow markers preserve access via auto scale. Units are separated again on actual stored metadata. Missing/partial rows excluded; exact forecast snapshots separate; same-date revisions selected within strict identity. Baseline preserves IDs, DB schema, collector settings and existing PWA script path.
- SVG lines, grouped bars, discrete points, day-level directional frequency, conditional stacked generation; summary, paired correlation and CSV. Stacking falls back to line when provider, day coverage or nonnegative requirements fail. Frequency is not an hourly wind rose. No regression/FFT or OHLC reconstruction without validated raw data.
- IntersectionObserver loads only near-viewport cards; at most two active jobs, 24 in-memory cache entries (2 minute TTL), 200-row metadata sample, 6000-record cap per card, 500-row pages, no new DB functions. Exact location filtering reduces payload. Long-term aggregation, database query plans, measured latency and full provider coverage are follow-ups; no production benchmarking yet. Category and item filters are available to bound work.
- Unit tests use synthetic data; browser tests use mock database responses only. Check generated parity and browser regression before merging. Rollback: close this PR; after integration revert its specific commit without resetting main.

- Incorporated browser fixture origin fix from d7b3690707dcb28d3536cf636c71e6561d3ae550; all provider/DB requests in browser tests are mocked or blocked.

## Semantic classification expansion

All 703 catalog items are assigned to named themes, including 69 unsupported entries shown as a separate pending list. Supported entries occupy 56 thematic panels / 311 chart or event slots, with 176 single-axis slots retained for incompatible units or semantics. No single-metric thematic panel. See docs/OBSERVATION_CLASSIFICATION.md for the full before/after audit. Event values are shown in dated pages rather than coerced to numeric values. Responsive subchart grid; existing bounded query and cache preserved. Browser regression still required.
