#!/usr/bin/env bash
set -euo pipefail
# Fixture only. Never run against an existing production database.
[[ "${PGDATABASE:-}" == quota_fixture && "${PGHOST:-}" == localhost ]] || exit 2
psql -X -v ON_ERROR_STOP=1 -c 'create role anon; create role authenticated; create role service_role;'
psql -X -v ON_ERROR_STOP=1 -f world_backend/nexus_ai_quota.sql
psql -X -v ON_ERROR_STOP=1 -f world_backend/nexus_ai_quota.sql
psql -X -v ON_ERROR_STOP=1 <<'SQL'
do $$
begin
  if has_function_privilege('anon','public.nexus_ai_reserve_attempt(uuid)','EXECUTE')
     or has_function_privilege('authenticated','public.nexus_ai_reserve_attempt(uuid)','EXECUTE')
     or not has_function_privilege('service_role','public.nexus_ai_reserve_attempt(uuid)','EXECUTE')
     or has_schema_privilege('anon','nexus_ai_private','USAGE')
     or has_schema_privilege('authenticated','nexus_ai_private','USAGE')
  then raise exception 'quota role isolation failed'; end if;
end $$;
SQL
owner=00000000-0000-4000-8000-000000000001
reserve() {
  psql -X -qAt -v ON_ERROR_STOP=1 -c "set role service_role; select public.nexus_ai_reserve_attempt('$owner');"
}
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
pids=()
for i in $(seq 1 12); do reserve > "$dir/$i" & pids+=("$!"); done
for pid in "${pids[@]}"; do wait "$pid"; done
[[ $(grep -hxc t "$dir/"* | awk '{s+=$1} END {print s}') == 1 ]]
[[ $(grep -hxc f "$dir/"* | awk '{s+=$1} END {print s}') == 11 ]]
[[ $(reserve) == f ]]
for i in $(seq 2 10); do
  psql -X -q -v ON_ERROR_STOP=1 -c "update nexus_ai_private.quota set next_allowed_at=clock_timestamp()-interval '1 second' where owner_id='$owner';"
  [[ $(reserve) == t ]]
done
psql -X -q -v ON_ERROR_STOP=1 -c "update nexus_ai_private.quota set next_allowed_at=clock_timestamp()-interval '1 second' where owner_id='$owner';"
[[ $(reserve) == f ]]
psql -X -q -v ON_ERROR_STOP=1 -c "update nexus_ai_private.quota set utc_day=(clock_timestamp() at time zone 'UTC')::date-1 where owner_id='$owner';"
[[ $(reserve) == t ]]
[[ $(psql -X -qAt -v ON_ERROR_STOP=1 -c "select attempts from nexus_ai_private.quota where owner_id='$owner'") == 1 ]]
echo 'PASS: concurrent reservations, cooldown, day cap, rollover, role isolation, migration repeat'
