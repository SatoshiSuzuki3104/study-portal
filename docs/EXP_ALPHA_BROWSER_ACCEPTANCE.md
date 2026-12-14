# EXP-α isolated browser acceptance

Run python tests/browser/test_exp_alpha.py after installing existing browser
requirements and Chromium. It serves the actual branch ES modules at a mocked
HTTPS origin and aborts all unrecognized requests. Uses synthetic account,
qualification, paper and atomic in-memory storage, not production data.
Exercises runtime mounts, search, SVG, recall navigation, note editing,
reference selection, save, backup, account transition and isolation at
390/768/1440 px. These are viewport cases, not physical devices.
The existing browser-regression job explicitly enumerates scripts; this
new standalone test is not automatically executed by that job. Coordinator
must review and add it to the shared workflow or run it separately.
No shared workflow modification, production DB, or claim of execution.
