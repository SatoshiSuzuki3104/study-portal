# Public observation static delivery pilot — #485

Phase 1: #505 merged (disposable development DB). This phase is different: public observations only.
Base: b87c1019f3dae5f03d59c863722a5be53216a878

Candidate delivery: existing JMA collector parser → bounded immutable daily JSON → reviewed static hosting → browser fetch by day. Personal study state, auth, private diary, existing DB credentials, history and schedules stay unchanged.

The prototype uses only the Osaka main/detail JMA tables (18 metrics, including 3 derived). Missing/qualified fields fail completeness; no forecast substitution. Full canonical records are retained with provenance, raw hash, units, timestamps and IDs. A temporary file is verified before atomic replacement. No persistent publishing occurs in this PR; CI artifact is temporary (one day). Existing production collection runs unchanged. No external paid account or automatic failover.

Rights: https://www.jma.go.jp/jma/kishou/info/coment.html ; attribute JMA and mark processing. Review third-party rights separately per provider. https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits — Pages has finite storage and bandwidth limits; do not treat it as unlimited bulk storage. Before selecting hosting, measure current deployed size, daily/annual payload, correction windows, cache hit rate and request volumes. Public static files must never contain personal or credential data. Avoid duplicating the same provider pulls in production.

Next: verify real source and fixture, design bounded monthly/day partition + manifest and correction/last-good policy, confirm storage and quota budget; choose approved persistent hosting. Then coordinate existing collector output and frontend read paths with #249, compare canonical rows and test offline/PC/mobile before switching. Do not disable production collection or migrate/delete data until rollback and actual parity confirmed. Rollback of this pilot: revert its independent commit; no production routing change.
