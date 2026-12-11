# EXP-γ integration handoff

The host entry point is createExpansionHost(getContext, navigate). It owns
one opt-in mount at a time. On an existing screen entry, call open with
EX04, EX09 or EX10 and a dedicated root supplied by the existing screen.
On navigation away call close; on sign-out, account switch, permission
or date change call refresh synchronously (or dispose). No automatic open.
The caller owns the actual account authority, date, navigation resolver,
storage access and verified measurements. Existing Academy remains default.
Do not pass tokens or credentials in scope, nor arbitrary URL navigation.

The integration coordinator must approve exact host roots and shared event
bindings before changes to the main HTML, study template, header or SW.
For EX10, use the already authenticated EX01 index and read-only approved
EX02/08/06/04/05 summaries. Until integrated the cards stay unavailable.
No new database, local storage, network requests or polling.

This batch also rejects sparse inputs and ignores obsolete detached controls.
The host does not persist checkpoints, set startup preferences, or claim
real account authentication. The Node DOM fixture is not a real browser test.
Before release: register isolated browser tests, run all four themes and
mobile widths, confirm actual data/backup and performance, and resolve the
existing service-worker regression. Rollback: revert this focused commit.
