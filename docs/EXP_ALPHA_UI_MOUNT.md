# EXP-α independent UI mount contract

knowledge-ui.mjs exports mountKnowledgeMap(root, bridge) and mountRecall(root, bridge).
The coordinator supplies dedicated empty child containers, not an existing pane root.
Mount only on explicit entry; both return refresh/clear/dispose callbacks.
On account switch the host must clear/dispose immediately, including inactive panes.
The common header must reuse the same scoped bridge, not create a second index.
The host supplies the existing navigation callbacks and draft confirmation guards.
No HTML injection, external requests, added libraries, timers or global CSS.
The initial related display is a bounded evidence list (max 12), not a graph yet.
Recall shows up to 30 existing candidates and delegates navigation; grading remains
in the existing screen. No new history writes or fabricated completion data.
Synthetic DOM event tests verify wiring logic; actual browser, accessibility,
four-theme/mobile and production host integration remain pending.
