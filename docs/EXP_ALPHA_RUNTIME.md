# EXP-α shared runtime integration contract

The host creates one createAlphaRuntime(host), only after existing storage and
account initialization. Its context callback may use portalDiscoveryContext(),
which returns null during transition/storage fault/conflict. The host must call
onAccountChange synchronously at transition start before displaying another
account, including same-account logout/login. Search, note reference picker
and recall summary reuse the same scoped learning bridge. UI modules import
only on mount. The coordinator provides three dedicated empty DOM containers
in existing panes, not a replacement of the existing pane itself. The host
calls refresh after relevant record changes and unmount before normal exit;
unmount honors the note editor's unsaved-draft confirmation. Account transition
always clears private UI without exposing it to the new account.
The host supplies existing source and navigation callbacks per other contracts.
The note repository requires an approved durable atomic read/compareAndSwap
adapter. portalDB.put directly on a new account key is NOT approved: it could
conflict with cloud state and cross-tab write ownership. Never bypass
portalStore, cloud normalization/merge, or verified flush. No new key, schema,
or persistence implementation is included here. Missing storage fails closed.
Actual host registration, persistence adapter, real browser and theme tests
remain required. The tests use synthetic context and source callbacks.
