# Static API / DB contract index

Commit: `d1b3f7a7c5e3c86098a89652b4df632005b9a27b`

Fixed scope; source declarations and fixture only. Not a deployment or permission audit.

| Kind | Name | Evidence | Scope |
|---|---|---|---|
| literal | /auth/v1/token?grant_type=refresh_token | [cloud.js:572](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/cloud.js#L572) | source |
| dynamic | /rest/v1/study_portal_state?user_id=eq. | [cloud.js:740](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/cloud.js#L740) | source |
| literal | /rest/v1/rpc/study_portal_commit | [cloud.js:805](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/cloud.js#L805) | source |
| literal | /auth/v1/token?grant_type=password | [cloud.js:1151](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/cloud.js#L1151) | source |
| literal | /auth/v1/logout?scope=local | [cloud.js:1207](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/cloud.js#L1207) | source |
| dynamic | /rest/v1/study_portal_state?select=revision,payload&user_id=eq. | [cloud.js:1393](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/cloud.js#L1393) | source |
| dynamic | /rest/v1/ | [frontend/world/observation-repository.js:29](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/frontend/world/observation-repository.js#L29) | source |
| literal | /v1/grade | [nexus-ai/server.cjs:43](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/nexus-ai/server.cjs#L43) | source |
| literal | /v1/status | [nexus-ai/server.cjs:43](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/nexus-ai/server.cjs#L43) | source |
| literal | /v1/world-insight | [nexus-ai/server.cjs:43](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/nexus-ai/server.cjs#L43) | source |
| literal | /v1/status | [nexus-ai/server.cjs:51](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/nexus-ai/server.cjs#L51) | source |
| literal | /v1/world-insight | [nexus-ai/server.cjs:74](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/nexus-ai/server.cjs#L74) | source |
| literal | /auth/v1/user | [supabase/functions/nexus-ai-insight/index.ts:22](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/supabase/functions/nexus-ai-insight/index.ts#L22) | source |
| literal | /rest/v1/rpc/nexus_ai_reserve_attempt | [supabase/functions/nexus-ai-insight/index.ts:47](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/supabase/functions/nexus-ai-insight/index.ts#L47) | source |
| table | public.study_portal_state | [tests/fixtures/isolated_study_portal_schema.sql:4](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/tests/fixtures/isolated_study_portal_schema.sql#L4) | fixture |
| table | public.study_portal_history | [tests/fixtures/isolated_study_portal_schema.sql:10](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/tests/fixtures/isolated_study_portal_schema.sql#L10) | fixture |
| rpc | public.study_portal_commit | [tests/fixtures/isolated_study_portal_schema.sql:28](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/tests/fixtures/isolated_study_portal_schema.sql#L28) | fixture |
| literal | rpc/world500_log | [world_backend/collect.py:237](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/world_backend/collect.py#L237) | source |
| dynamic | /rest/v1/ | [world_backend/collect.py:240](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/world_backend/collect.py#L240) | source |
| literal | rpc/world500_ingest | [world_backend/collect.py:253](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/world_backend/collect.py#L253) | source |
| literal | rpc/world500_log | [world_backend/collect.py:260](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/world_backend/collect.py#L260) | source |
| literal | rpc/world500_log | [world_backend/collect.py:478](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/world_backend/collect.py#L478) | source |
| table | public.world502_backfill_jobs | [world_backend/migration_502.sql:3](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/world_backend/migration_502.sql#L3) | source |
| rpc | public.world502_enqueue | [world_backend/migration_502.sql:18](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/world_backend/migration_502.sql#L18) | source |
| rpc | public.world502_claim | [world_backend/migration_502.sql:23](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/world_backend/migration_502.sql#L23) | source |
| rpc | public.world502_finish | [world_backend/migration_502.sql:27](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/world_backend/migration_502.sql#L27) | source |
| table | nexus_ai_private.quota | [world_backend/nexus_ai_quota.sql:5](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/world_backend/nexus_ai_quota.sql#L5) | source |
| rpc | public.nexus_ai_reserve_attempt | [world_backend/nexus_ai_quota.sql:13](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/world_backend/nexus_ai_quota.sql#L13) | source |
| table | public.world500_records | [world_backend/setup.sql:4](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/world_backend/setup.sql#L4) | source |
| table | public.world500_revisions | [world_backend/setup.sql:11](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/world_backend/setup.sql#L11) | source |
| table | public.world500_runs | [world_backend/setup.sql:15](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/world_backend/setup.sql#L15) | source |
| rpc | public.world500_ingest | [world_backend/setup.sql:31](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/world_backend/setup.sql#L31) | source |
| rpc | public.world500_log | [world_backend/setup.sql:47](https://github.com/SatoshiSuzuki3104/study-portal/blob/d1b3f7a7c5e3c86098a89652b4df632005b9a27b/world_backend/setup.sql#L47) | source |
