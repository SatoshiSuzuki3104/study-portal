# Observation → research draft handoff

Base: 1c539cdc39a4080234d565a6887a345f9fa49f6c. Completes a missing connector identified in #418; not a replacement for EXP #381/#382/#383. No change to their files.

- Host explicitly mounts one action on a selected numeric graph. It supplies a current selection (1–4 series), canonical catalog Map, and authorized session scope/epoch stable across navigation. Project `kind` from the existing series identity and retain the actual source, unit, location and forecast snapshot. The host must check the graph generation before supplying it. Do not use candidate provider metadata as actual provenance.
- The action opens the existing #418 research screen via an injected synchronous route and fills `paperResearchQuestion` and `paperResearchContext` only on click. Existing nonempty text is retained unless the owner confirms replacement. Dispatch the question input event to reuse the existing generation gate. No automatic prompt submission, navigation to external sites, research completion, or note save.
- Metadata only, no raw observation values, credentials, account identifier or unverified conclusions in the draft. Distinguish OBS/FCST/ANALYSIS/DERIVED/CALC, require forecast snapshot, no transformed/index/event/clock/rose data. Unknown quality and provenance remain unverified.
- 17 synthetic assertions executed on authored function bodies, including rejection, stale identity, replacement confirmation, missing form. Committed Node test must run through CI; formatting, real DOM/browser and actual host wiring remain unverified. No changes to shared UI, generated bundles, service worker, storage keys, database or paid API.
- Integration: after #418/EXP review, coordinator #249 approves graph mount and existing paper route, adds host adapter and browser tests (navigation, scope switch, stale graph, cancel, PWA), regenerates affected bundles, then verifies actual device. Do not merge this draft independently before coordination. Rollback: close draft or revert isolated commit after review.

## Follow-up hardening

The scope and nonnegative integer epoch are captured as primitive values before navigation. A host mutating the same session object cannot bypass the check. Guest/public scopes and invalid epochs are rejected. One action per root, detached roots cannot act, and dispose is idempotent. The actual host must supply a monotonically changing authentication epoch and authorized opaque scope. Added synthetic tests for in-place mutation, confirmation-time scope change, invalid session and UI lifecycle; no shared paths touched.
