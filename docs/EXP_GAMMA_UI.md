# EXP-γ Phase II independent DOM mounts

> PR #383 の独立開発時点の記録です。統合後の実装は [8d3b18d0](https://github.com/SatoshiSuzuki3104/study-portal/commit/8d3b18d0) とその後の変更を参照してください。本番での受入確認は別途必要です。

EX04 and EX09 now have opt-in DOM mount functions in exp-gamma-ui.mjs. The
integration coordinator must mount inside the existing OJT/settings surfaces,
not in a new main tab. Use the authenticated caller's getContext; never derive
scope from an untrusted import. On account switch, call refresh or dispose
synchronously before showing the new account. On navigation away, dispose.
The module uses textContent and native controls, with no global CSS, external
requests, timers, or startup import. A focused heading follows user navigation.
No actual app mount, account event binding, real browser layout, or theme/device
acceptance is claimed.

EX04 stages, results, explicit checkpoint text export/import, conflict rejection,
and explicit discard are wired to the existing independent functions. A checkpoint
is not a persistent save; do not claim IndexedDB or cloud sync. Existing completion
records are untouched. EX09 shows normalized measurements and optional validated
physical storage audit; unconnected state fields are explicit. Browser storage
estimate executes only after click, and late results are ignored after refresh or
dispose. No quota or billing estimate from physical size. Remaining adapters and
capacity forecast display still require integration.

Dedicated Node tests exercise synthetic DOM behavior and scope change. They do
not replace browser-regression or real-device checks. Shared header, HTML, CSS,
Service Worker and existing modules remain unchanged. Rollback: revert focused
commit after approved integration or retain draft without merging.
