# World chart axis review — 2026-12-09

PR #393: WebKit visual artifact 16275156538, workflow 48287467286.
One of 360 comparisons exceeded the review threshold: dark-WX-populated-1200.png,
733 of 699545 pixels (0.1048%; threshold 0.1%). Base/head/diff inspection
shows changes concentrated in the intended unit, Y-axis tick positions and
year label. No new card overflow in report.json. The review uses isolated
fixtures, not a production device or every indicator. No threshold change.

Follow-up: adapt date label precision to the displayed span while retaining
exact date coordinates and accessible date labels. Short spans retain MM/DD, spans of at least
180 days use month labels with year context, and sufficiently long spans with
unique tick years use year labels. Daily cursor/readout and values are unchanged.
56 date-span/start-date combinations are checked, including leap day and
year-boundary cases. The existing 180 grouped-bar cases are retained.
