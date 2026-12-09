# EXP-α Study Portal host adapter

createStudyPortalAlpha(api) is the independent integration entry point. Its
callback names are mapped to actual main 859009651cdb86b075ad569ebb4c5b40c9f529ee:
sp40SearchRows/sp40Move in frontend/study/study.template.js; sp32ReviewRows,
learn, activityDateLabel and todayJST in the main HTML; paperRows,
paperKeywords and paperDue in paper.js; workRows in study source and
text417Rows/text417Label in text417.js. The existing four native navigation
modes are qual/paper/practice/text. The host supplies hasDraft, confirm,
newId, now and portalDiscoveryContext. No new global navigation or writes.
Qualification search includes existing genre-only registered items, but
review remains limited to the existing sp32ReviewRows, never fabricated.
The optional event target observes nexus-discovery-context scope changes.
The coordinator MUST also invoke onAccountChange before any private state
transition, because the event may occur after state replacement.
Catalog/encyclopedia and durable storage remain explicit approved adapters;
missing storage disables note mounting. Shared HTML, generated bundles,
cloud.js, storage.js and CI are untouched. The next integration step requires
a reserved shared-file slot, approved storage field/merge contract, and
dedicated mount roots. Synthetic unit tests are not proof of live wiring.
