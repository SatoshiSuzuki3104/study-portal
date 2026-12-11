# EXP-α EX01/EX08 existing learning bridge

The independent bridge receives host callbacks, not a copy of the personal state.
Qualification: reviewRows = sp32ReviewRows, learn = learn, label = activityDateLabel,
navigate = activityNavigate. Paper: rows = paperRows, keywords = paperKeywords,
due = paperDue, navigate = host-approved existing navigation using paperChoose.
today = todayJST. activeScope = authenticated host account identity, never user input.
The host calls refresh on entry and after registration/deletion/edit/account events.
On scope mismatch the bridge clears the index and refuses operations. Discard it
on account switch. Paper due is a boolean from the legacy rule, projected to
today when true; no exact historical due date is invented. Missing explanation
is excluded from recall; search can include registered paper metadata.
No history write, new scheduling algorithm, fetch, timer or new DB is introduced.
Only qualification and paper projections are implemented. Engineering, books,
encyclopedia, observation adapters and DOM/header/route wiring are still pending.
Test fixtures mirror existing function shapes but are synthetic. Host callbacks
must check actual permissions and use existing navigation, including draft guards.
Refresh failure must be surfaced and stale results hidden by the host.
