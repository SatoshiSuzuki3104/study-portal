# EXP-α additional source projections

The optional source factory supports workRows(), text417Rows()/text417Label(),
canonical world500_catalog.json metrics and encyclopedia manifest.items. The host
must supply these existing read paths and trusted navigation callbacks. Catalog
and encyclopedia are indexed as separate kinds with the original metric ID.
Encyclopedia search only includes manifest entries marked 作成済み with a file;
this is a metadata declaration, not verification of content quality or availability.
A manifest revision is converted to text for the common reference contract.
Private records are scoped to the active account. Book and encyclopedia review
require an explicit host review callback and available=true; no review history
or due dates are invented. No new fetch, storage, schedule or article body load.
The host must enforce access, supply navigation with existing draft guards,
and call refresh after relevant changes. These are independent projections
tested with synthetic inputs; actual host wiring and UI remain pending.
