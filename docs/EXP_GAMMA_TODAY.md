# EXP-γ Phase III independent home projection and capacity display

> PR #383 の独立開発時点の記録です。統合後の実装は [8d3b18d0](https://github.com/SatoshiSuzuki3104/study-portal/commit/8d3b18d0) とその後の変更を参照してください。本番での受入確認は別途必要です。

EX10 consumes the proposed EXP-α/β home summary contract. The integration
boundary must authenticate scope, select the existing shared JST date, validate
provider integration and resolve feature IDs through existing navigation. The
projection does not call providers, search, analyze, fetch, or store anything.
Counts and as-of timestamps only; no private text or provider-supplied URL.
Missing, duplicate, foreign-scope, wrong-day and unintegrated summaries fail
closed. Ready cards navigate only after a fresh scope/date/state check. The
caller must refresh/dispose on account or date changes. EX01 is a route to the
existing single index, not an additional index. Academy remains the fallback
startup destination; actual preference storage and header integration pending.

EX09 capacityDisplay uses capacityForecast from the prior implementation.
The caller must verify the billing quota and billing-period compatibility.
Physical DB size is never used as billed usage. No actual quota data provided.
The projection supplies usage, limit, growth, sample count and timestamp for
future display; no graph rendering, polling or new dependency. It is connected
to the independent monitor DOM only, not the production settings screen.

Synthetic Node tests cover missing/foreign/duplicate summaries and quota
guards. Real browser layout, full navigation, persistence, billing evidence,
performance and production checks remain pending. Existing modules, HTML,
CSS, SW and DB unchanged. Do not merge until coordinator approval and CI.
