# EX03 independent note UI

mountResearchNote(root, repository, options) mounts into a dedicated empty
container on explicit entry. The repository must implement the existing EX03
contract. Options provide trusted scope, activeScope, newId, now and confirm.
The host must dispose immediately on account change, and consult canLeave
before navigation. The editor exposes all core text fields, existing reference
labels, search, save, and explicit JSON backup/restore. Existing references are
preserved on edit; reference selection/addition, deletion and file download
are not implemented. Save and restore require durable repository success.
No actual IndexedDB adapter, shared HTML, or cloud synchronization is added.
Synthetic DOM tests exercise explicit saving, failure and scope transitions.
Actual browser, mobile, accessibility and theme review remain required.
