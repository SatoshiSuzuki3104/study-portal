# Phase 2 — shared world lazy loader (staged)

Base: 62b49644fc5860f7d18c960a30be43ef48e969a0.

The existing world bundle and canonical browser catalog are dependencies of world log, statistics and diary. The diary shares date navigation, record focus, direct opening of a selected day's observations and bundle import/export. Do not defer world initialization only on the two observation tabs.

The staged world-loader.js provides pre-load navigation hooks and loads the catalog before the world bundle. It retains the requested diary date, uses the actually visible pane on completion, and never reexecutes a successfully loaded catalog on a network retry. It locks only the shared date/observation controls during loading; regular diary controls remain available. A script initialization failure asks for a full reload, not global redeclaration.

The current HTML and sw.js are intentionally unchanged because PR #243 also modifies them. After #243 is integrated, re-read current main, replace the two eager script tags with a deferred world-loader.js tag before portal4.js, add the loader to ASSETS while retaining both original assets, and bump the cache revision. Check the current exact asset version queries before activation. Run the entire browser regression and add actual offline loader delivery coverage. Do not merge an activation PR until those tests pass.

This PR exercises the actual loader and current world scripts in the isolated Chromium world smoke fixture, including no startup request, catalog/bundle order, retry without duplicate catalog, selected date preservation and navigation without another download. Production and iPhone/iPad performance remain unmeasured. The runtime startup is unchanged until activation. Rollback: revert this commit.

## Integration refresh and failure isolation (2026-12-08)

Previous head failed waiting for the log connection-status message after successful lazy initialization and selected date checks. Root cause is not yet confirmed. Keep the complete latest-main eager smoke regression intact and add a separate lazy regression using a new browser page, explicit no-DB fixture and diagnostic status, page errors and unhandled promise errors. No timeout increase or assertion relaxation. Merge latest main into the task branch only; main integration is reserved for Issue #249 coordinator.

## UTF-8 fixture correction (2026-12-08)

Run 48042017337 / job 147393495778 reported a mojibake Supabase setup message, no page errors and no rejected promises. The dynamically fetched classic scripts were served by a synthetic page without an explicit charset. Declare UTF-8 in both HTML and JavaScript fixture responses, assert the document charset, and specify UTF-8 for dynamic scripts. Preserve all Japanese status assertions and existing timeout. Align the staged bundle query with main's clock-axis-5 revision. The live application is still unchanged; the next CI must verify the correction.
