# Cloud AI trial (world graph only)

This branch adds an owner-authenticated Supabase Edge Function, not a deployed service. It calls Gemini 3.1 Flash-Lite using the shared prompt contract. Only numeric public observation series are supported in the first trial. No billing changes, applied DB migration, automatic fallback, or production requests are made by this commit.

1. Create a dedicated Google AI Studio API key in a project with billing disabled. Confirm the chosen model has a free tier for the account and region; review data use terms. Never send private answers or personal information. Do not share the key in chat or commit it.
2. In Supabase Edge Function Secrets set NEXUS_GEMINI_API_KEY, NEXUS_AI_OWNER_ID (the authenticated owner's user UUID), and NEXUS_AI_FREE_ONLY_CONFIRMED=1 only after verifying billing is disabled. Supabase URL and anon key are platform-provided. This flag is an operator attestation, not a billing status API. Provider quotas are enforced by Google. The application additionally requires the optional quota RPC migration below. Keep the pilot private and do not enable billing.
3. From a checked-out branch with authorized Supabase CLI, deploy with supabase functions deploy nexus-ai-insight --project-ref YOUR_PROJECT_REF. Confirm JWT verification and owner gate. No deployment credentials are stored in this repository. Review bundling of the shared JSON import before production.
4. After integration and Pages deployment, sign in and open a numeric world graph. Press AI考察. Check provider/model/prompt label and source IDs. Verify real model response, iPhone/iPad, PC off, anonymous/wrong owner denial, invalid input, quota failure, and no key in browser traffic. Existing local grading remains unchanged.

Official: https://aistudio.google.com/apikey ; https://ai.google.dev/gemini-api/docs/pricing ; https://supabase.com/docs/guides/functions/deploy ; https://supabase.com/docs/guides/functions/secrets .

Rollback: revert this commit on integration branch, remove or disable the Edge Function, revoke the dedicated API key. No observation data or storage schema changed.

## Browser-only pilot deployment
After integration approval, passing CI, quota migration and billing verification, use Edge Functions > Deploy a new function > Via Editor. Select a blank/Hello World template, name the function `nexus-ai-insight`, and replace index.ts with the complete contents of `docs/nexus-ai-insight-dashboard.txt`. This is a generated snapshot; regenerate from the source contract and function after updates. Keep JWT verification enabled and the server owner gate; never insert secrets in the editor. Deploy, then verify with the signed-in NEXUS UI. No deployment was performed by this commit.

## Request cancellation
Authentication and provider fetches combine the incoming request signal with existing timeouts. Cancellation is best-effort: the Edge runtime must propagate client disconnects, and provider computation or quota consumption may continue. This is not a distributed rate limiter or proof of billing status. Do not deploy until both are independently verified.

## Mandatory quota gate for the trial
Review and apply `world_backend/nexus_ai_quota.sql` only with explicit production authorization. The service-role key is server-only and must never be exposed to clients. Atomic reservation permits at most 10 provider attempts per UTC day per owner, spaced at least 60 seconds apart by reservation time. This conservative trial setting is not a claim about Google free-tier limits. Failed or cancelled attempts count; no refunds or retries. Missing RPC, missing credentials, or malformed responses fail closed. Verify concurrent reservations, day rollover, denial for anon/authenticated roles, and failure paths in a disposable PostgreSQL environment before applying. Reservation spacing is not proof of upstream execution exclusivity. Billing must independently remain disabled. Existing observation tables are untouched.

## Release hold
The browser cloud execution gate is disabled in this integration revision. Neither an old nor a new Edge endpoint is contacted from this UI while the gate is false. A separate reviewed release commit is required after billing verification, quota migration authorization, and production endpoint validation. This is a browser release gate, not protection for previously deployed clients or endpoints.

## Diagnostic-only follow-up
A production synthetic request returned HTTP 502 `ai_unavailable` after the owner reported a successful invalid-input test. This does not establish whether the provider was called. The diagnostic revision adds fixed stage identifiers to failure responses and logs, and numeric upstream HTTP status for provider failures. No raw output, credentials or exception text is logged. The release gate remains disabled. No quota bypass, retry, billing change or schema change. Review and pass CI before replacing the deployed editor snapshot. For diagnosis without any new provider attempt, inspect the current quota row via a read-only aggregate query and the existing function invocations. A reservation does not prove a provider call.

## Output-contract follow-up
The owner reported a diagnostic production trial: 502, 6.40 s, stage output_contract. This confirms successful provider response and JSON decoding, not semantic validity. Align the world-only request schema with profile maxSections, permitted kinds and actual input evidence IDs; retain all existing output acceptance rules. Add fixed validation reason codes, never raw model output. The shared prompt contract remains unchanged. This is a candidate fix, not proof of the exact failed predicate or production success. No retries or quota bypass.

## DISCOVERY dialogue candidate (#545)

The same Edge Function accepts the explicit `discovery_dialogue` profile alongside the existing world insight contract. It shares the owner gate, free-tier attestation, atomic quota, model and timeouts. No provider search, external-page fetch or image upload occurs. The browser displays the card's original link and labels the general knowledge and inference returned by Gemini. The request includes only the selected card metadata, question and up to three preceding exchanges. Uploaded observation CSV contents and imported planet records stay local.

The browser gate remains disabled pending the reviewed release. Verify the deployed profile with the owner account only after checking the existing quota and free-tier settings. A failed or cancelled send can still consume an existing attempt. The UI offers a manual retry. Conversations are held on the device, with persistence available by explicit opt-in for each item and account. Roll back through a reviewed revert and restore the previous Edge Function revision if it was deployed.

## Kitchen photo diary

The `kitchen_photo` profile reuses the same owner check, free-only attestation and atomic attempt limit. A user's explicit consent precedes every send. A resized JPEG (maximum 960px, bounded encoded size), recipe ID and recipe name are submitted; the original file/EXIF and private account history are not transmitted. Google receives the image, so do not include people, documents or personal information. Images and evaluations remain in a separate account-scoped device IndexedDB; no new DB storage or sync and no game rewards. Photo evaluation is subjective and cannot establish taste or food safety. Confirm the existing billing attestation, JWT and deployed profile before considering AI production verified.

The diary backup is separate from study and grove exports. It contains all registered resized JPEGs and evaluation history for the active signed-in scope, including retired recipe IDs. AES-GCM binds the file to that scope with a user passphrase (PBKDF2-SHA256, random salt). Restore adds missing IDs atomically and skips existing IDs, including their reviews. Lost passwords cannot be recovered. The local IndexedDB is not encrypted against other users of the same browser profile. Use a private device profile and keep original files separately. Revert the PR to roll back without deleting the diary database.
