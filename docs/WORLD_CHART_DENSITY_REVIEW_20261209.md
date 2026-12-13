# PR #404 visual follow-up and dense grouped-bar guidance

## Visual audit — 2026-12-09

Workflow 48290691873: Chromium artifact 16279030055 and WebKit artifact
16277296287. All 16 flagged base/head image pairs were inspected.
The nonzero RGB difference bounding boxes were each two raster rows high,
at the intended zero baseline, with no other changed pixels in those pairs.

| Engine | Viewport | Changed pixels per theme | Difference bounding box |
| --- | --- | --- | --- |
| Chromium | 390 | 534 | (43,764)–(311,766) |
| Chromium | 768 | 1153–1154 | (85,722)–(662,724) |
| Chromium | 1200 | 916 | (64,687)–(523,689) |
| WebKit | 768 | 1154 | (85,753)–(662,755) |

Each row covers light, dark, green and sepia themes. Both report.json files
report no new card overflow. These comparisons use isolated fixtures, not
all 700 indicators or production devices. Review thresholds are unchanged.

## Dense bar guidance

Show a small note for grouped bars narrower than 2 SVG units, advising
the existing period zoom or series selection. This is a conservative
coordinate-space heuristic, not a measured screen-pixel accessibility
threshold. No aggregation, filtering, minimum-width inflation, or changes
to stored values, chart geometry, or network requests.

The 17 grouped-bar cards (59 catalogue indicators) were evaluated using
their configured metric counts, two plot widths (503 and 643 SVG units),
and seven spans (7, 30, 90, 180, 365, 730, 3650 days): 238 conditions,
zero geometric overlap failures, 149 guidance conditions. This is not
a real-data/browser rendering test. Actual selected series may differ.
