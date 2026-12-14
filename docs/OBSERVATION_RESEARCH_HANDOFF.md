# Observation → research draft handoff

PR #612 owns the research workspace. The observation dashboard binds each action to the visible series, zoom dates and current chart generation. Account changes invalidate the draft transfer. Local guest mode uses only the chart description from #418. No observation values are copied to the paper form.

- Host explicitly mounts one action on a selected numeric graph. It supplies a current selection (1–4 series), canonical catalog Map, and authorized session scope/epoch stable across navigation. Project `kind` from the existing series identity and retain the actual source, unit, location and forecast snapshot. The host must check the graph generation before supplying it. Do not use candidate provider metadata as actual provenance.
- The action opens the existing #418 research screen via an injected synchronous route and fills `paperResearchQuestion` and `paperResearchContext` only on click. Existing nonempty text is retained unless the owner confirms replacement. Dispatch the question input event to reuse the existing generation gate. No automatic prompt submission, navigation to external sites, research completion, or note save.
- Metadata only, no raw observation values, credentials, account identifier or unverified conclusions in the draft. Distinguish OBS/FCST/ANALYSIS/DERIVED/CALC, require forecast snapshot, no transformed/index/event/clock/rose data. Unknown quality and provenance remain unverified. Numeric graph styles are explicitly limited to line, bar, point, stack and snapshot. Forecast snapshots accept a valid ISO timestamp or the dashboard's three-element JSON snapshot, with at least one valid timestamp and no malformed nonempty entries.

## Verification and rollback

Run `node --test tests/frontend/*.test.cjs`, `python tests/browser/test_storage.py` (includes the Chromium/WebKit workspace fixture), and `python tests/browser/test_pwa_worker.py`. The fixture uses synthetic observations, local IndexedDB and a mock account scope. For rollback revert the workspace commits together, regenerate world500.js and restore the previous worker asset list with a fresh cache name. Keep existing paperStudy.researchNotes entries.

## Follow-up hardening

The scope and nonnegative integer epoch are captured as primitive values before navigation. A host mutating the same session object cannot bypass the check. Guest/public scopes and invalid epochs are rejected. One action per root, detached roots cannot act, and dispose is idempotent. The actual host must supply a monotonically changing authentication epoch and authorized opaque scope. Added synthetic tests for in-place mutation, confirmation-time scope change, invalid session and UI lifecycle; the dashboard and paper form share the same draft confirmation logic.

## Dashboard identity contract

For actual graph integration, pass the public observation series key from the existing dashboard unchanged as `item.key`. The full 32-position identity tuple (including dataset, adapter, aggregation, observation window and forecast snapshot) is preserved in the draft only when all selected series supply matching canonical keys. Malformed keys, mixed keyed/unkeyed selections and duplicate identities are rejected; unsupported structured provenance values and oversized drafts fail closed. Legacy metadata-only callers remain explicitly marked `display_metadata_only` and must not be used for the actual graph host. The tuple is provenance metadata, not raw values or authentication state. The source host must only supply public observation identity and must not attach credentials.
