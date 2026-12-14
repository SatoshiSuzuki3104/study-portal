# Lazy cognitive module (phase 2)

Base: ab502d625413e0d53e459a742574a50218d0dee9. The cognitive module is 176,718 uncompressed bytes. Replace its eager HTML script tag with a small deferred loader. The loader observes the existing memory pane's hidden attribute, including restored session navigation, loads the original versioned script once, and keeps controls inert until initialized. Network failures permit a user retry; a partial initialization asks for reload rather than redeclaring global constants.

Keep both assets in the PWA precache. This reduces initial script execution and declared startup script bytes, not necessarily PWA installation transfer. The existing memory module, keys, consent and recording behavior are unchanged. The cache revision is advanced to precache the new loader; existing service worker migration behavior is retained.

Extend existing cognitive browser regression to exercise no initial request, failure/retry, real initialization and no reload on repeated navigation. Extend the actual service-worker fixture to check offline delivery of both assets. These are Chromium fixtures; actual iPhone/iPad and production measurements remain required. Revert this commit to restore eager loading if necessary.
