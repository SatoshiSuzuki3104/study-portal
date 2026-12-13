# EQ data audit (2026-12-08 JST)

- Recovery run 47994147524 confirmed database date coverage EQ.16–49 (34/34). This is existence metadata, not an independent value comparison.
- EQ.03/.04/.06/.07 use retained VXSE53 reports, not a complete national catalogue. EQ.15 is rapid IERS EOP, not forecast.
- The group header is an exact selected-day/period-statistic count; it is not a historical completeness indicator.
- EQ.13 selects Sakurajima (JMA volcano 506). Source: https://www.data.jma.go.jp/vois/data/obs/kansoku/eq_num.php?id=506. The published daily count is used, not cumulative counts or explosion counts. Only completed days are written; absent/ambiguous data are not filled. Current-day partial count is excluded. Source-revision and source timestamp are preserved. Live runner/DB/UI verification is still required.
- EQ.10/.11/.12/.14 remain unimplemented until the official report types, temporal semantics, corrections and representative locations are validated. No synthetic values.
