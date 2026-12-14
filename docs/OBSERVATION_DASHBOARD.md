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

## Specialized graph expansion

{"total":703,"assigned":634,"pending":69,"panels":56,"cards":311,"single":176,"missing":0,"unclassified":0,"duplicate":0,"orphan":0} → {"total":703,"assigned":634,"pending":69,"panels":56,"cards":266,"single":122,"missing":0,"unclassified":0,"duplicate":0,"orphan":0}. Common positive reference-day index for JPY exchange rates, crypto prices and monthly GHG concentrations (raw units retained in tooltips/CSV). Strict HH:mm JST time plots plus original event ledger. Multi-location comparisons capped to 12 sampled IDs for relevant families, preserving per-location identity and existing 6000-row cap. GloFAS median and IQR width plotted separately, not interpreted as symmetric bounds. Browser fixture parses the PostgREST in.(...) operator without regex ambiguity. No raw record/DB changes. Pending 69 remain acquisition gaps. Upstream formatting changes are not overwritten; integration needs explicit conflict resolution.

## Main integration and annual comparison

Ported onto main a82e08b9b11cc1cc792546e6a00359af37dcccfb without overwriting upstream source edits. {"total":703,"assigned":634,"pending":69,"panels":56,"cards":266,"single":122,"missing":0,"unclassified":0,"duplicate":0,"orphan":0} → {"total":703,"assigned":634,"pending":69,"panels":56,"cards":248,"single":95,"missing":0,"unclassified":0,"duplicate":0,"orphan":0}. Added curated annual common-date index comparisons and explicit GHG growth ppb/year conversion, preserving original values and sign. Multiple series groups displayed automatically up to 48 series; additional groups expand on request, retaining 2-job and 6000-row caps. No catalog/DB/collector changes. Current main now includes stricter Prettier/Ruff/naming gate; source formatting still needs verification (not locally available). Do not merge without all gates. Roll back by closing PR; after integration revert the merge.

## Automatic observation commentary (no LLM)

Added local deterministic comments under rendered numeric charts, directional frequency charts, and event views. Uses validated displayed records only, reports first/last values, difference, maximum and coverage; direction uses circular bins; missing and insufficient values are explicit. No anomaly or cause asserted, no new fetches, API keys, model calls or costs. Multi-series comments explicitly identify the first displayed series rather than claiming whole-graph inference. This is a rule-based statistics engine, not generative AI. A future opt-in server-side model can receive bounded validated summaries and return grounded one-sentence comments with evidence, cached by date/series/model version; never expose credentials to Pages. Existing PR style gate previously failed and remains unresolved; latest main a3f30a9c2f888bebd9fde70b6f3cb19cf3b5d227 is not yet integrated. No merging.

## Quiet mode and cautious influence hypotheses

The displayed-series rule engine now returns exactly 日常 only for daily numeric panels with >=5 days and >=80% valid daily coverage in every displayed series, all ranges below heuristic thresholds, no unsupported/circular units, no forecast, and no persistent nonzero flagged event counts. This is a screening label for the selected period, not climatological normality or safety. It examines all displayed series (not only the first), chooses the strongest relative change among endpoint, consecutive-day jump and half-range, and reports dates, units, provenance and a curated possible influence plus follow-up evidence to check. Hypotheses are explicitly 未照合; no causal inference, no cross-panel fetches, no LLM, no additional API charge. Sparse series, unknown units and forecasts cannot receive 日常. Direction/event/clock views retain their separate evidence descriptions. Heuristic thresholds need domain calibration; no official warnings inferred. Main 1d0b86857643befe5c8d8ac3ea948541a9b85432 reviewed but not integrated; style/naming gate unresolved; do not merge until all gates pass.

## Semantic comment colors

Important stored/forecast changes are bold red; unverified explanatory hypotheses are blue; proposed follow-up evidence is green; ordinary/insufficient text remains muted. Structured segments originate from the rule engine, not arbitrary keyword highlighting. Theme-specific colors respond to dark, light, green and sepia without additional requests. Red is not an official alert; incomplete coverage stays explicit. Existing string-based analysis API and raw data are unchanged. Added synthetic unit and browser color assertions. Current main 7c2ae9b022552c39ec8f60910d53958835d0ba44 checked but not merged into the feature branch; formatting and integration gates remain outstanding. Rollback: revert this commit on the feature branch.

## Keyword-only comments and current main integration

Only numeric changes are bold red; up to two curated terms in each hypothesis and follow-up paragraph are blue and green respectively, with all remaining text using the ordinary theme color. Quiet stays plain. Plain-text DOM construction preserves every character and never injects HTML. Merged main 7c2ae9b022552c39ec8f60910d53958835d0ba44 into the feature branch, preserving Command Center UI and its regression test. New browser assertions cover inline-only highlighting. Full style/naming and browser gate must still pass; no direct main edit or DB change. Rollback: close PR or revert its merge.

## World analytics interaction and readability

Base eb241349af493cd894179d04357ef2e711ca56c0. Fixed the hidden commentary root cause: production CSS hides all aside elements in world stats mode; comments now use a div with role=note. Moved commentary directly below the chart. Compact controls and folded metric/axis/CSV detail, wider responsive grid and no empty stretched panels. Friendly model-grid names retain exact IDs in selection values, titles, requests, CSV and series identity; provider names used when available. Pointer/touch and keyboard date selection with guide line, per-series exact saved values and explicit missing days, no interpolation or new fetch. Current comments are deterministic heuristics, not a generative AI. Browser regression uses actual portal CSS and synthetic records. No DB, collector, service worker or global navigation changes.

## Integrated graph mode (phase 1)

Base c966543afe195f5a2d1070a4ee50e51405c92d14. Default integrated comparison combines matching themes, known units, period, graph types and fixed domains; AIR concentration group combines PM2.5, PM10, NO2, SO2, O3 (11 metrics) while keeping CO/dust separate. 248 → 211 chart definitions, 634 supported metrics exactly once, 55 themes, 73 remaining single-axis slots. Same-theme date synchronization without missing-value interpolation. AUTO queries at most 200 metadata rows and chooses one type by metric coverage, with tie priority OBS/ANALYSIS/DERIVED/CALC/FCST. No cross-type pooling. Empty candidate cards collapse into recoverable details. Existing row caps, provenance, manual selection, specialized plots and detailed mode preserved. Production availability unverified. No collector or schema changes. Browser and format CI required.

Latest main integration: 5d70ba99baf6321d87d6ee71065c7308d3ccf580. Preserve encyclopedia-button spacing and compact prompt browser tests. Explicit accessible select labels and discovery retry. Temporary formatter workflow removed before merge.

## Range bands and vertical profile

Base 43454be9f92131f5139a54f27dda7827fe97c882. Six explicit comparisons (height/thickness, potential temperature, upper wind/shear, solar counts, patents/papers, fuel price index) retain all supported IDs. {"cards":211,"single":73} → {"cards":204,"single":68}; no DB or catalog changes. Daily temperature/humidity bands require matching provenance and ordered min/max on consecutive dates. Pressure profile uses actual saved temperatures on matching pressure levels, logarithmic pressure axis, updated by date cursor. No sounding or causal inference, no extra fetches. Up to four matching profiles; gaps not connected. Original values and specialized modes preserved. Synthetic unit and browser assertions added. Production availability unverified. Rollback via revert.

Formatted using pinned project tools. Rebuilt from current main cfcf65b55f6ada5f905e39b1457222010a0b16c8 and retained concurrent astronomy and study UI regression tests. Temporary formatter removed from integration tree.

## Daily heatmap

Lazy per-chart daily heatmap uses already loaded series, no extra requests. Per-series min/max colors, missing dates in gray, zero preserved, raw displayed value on pointer/focus/click. Limits 12 series and 366 days; excludes clock and direction charts. No claim of hourly resolution or climatological anomaly. CI and production verification required.

## Pairwise correlation matrix

Lazy per-chart matrix of at most 12 already loaded numeric series. Pearson r and exact pairwise common-date count; fewer than three pairs or zero variance is undefined, not zero. No new requests or causal inference. Excludes clock and directional charts. Cross-category selection shares the matrix renderer. CI and real-data validation required.

## Typed pressure profiles

Separate relative humidity (850/700/500 hPa), wind speed (850/700/500/300 hPa), and daily maximum wind speed (925–300 hPa). Retain exact date and identity checks; do not combine different aggregation definitions. No added requests. Axes expand to include finite values without clipping. Daily maximum profiles are not simultaneous soundings. Additional humidity daily-mean levels remain excluded until aggregation parity is verified.

## Cross-domain correlation selection

The existing cross-domain analysis panel switches between pairwise lag analysis and a daily-observation matrix. Both use the current loaded chart candidates (maximum 200). Select up to 12 sourced, located numeric observations for the matrix. Series labels include units and available aggregation metadata. Pairwise coefficients use common date labels. This comparison does not establish synchronized observation windows or causality. The matrix uses raw daily observations. Forecasts, analyses, estimates, derived or transformed values, monthly/annual records, directions and times of day are excluded. The analysis method, paired selections, lag and matrix selections restore by series identity against the current candidates. Candidate refresh makes no data requests.
