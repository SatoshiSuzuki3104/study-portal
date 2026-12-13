-- Synthetic fixture only. Run after setup.sql against a disposable database.
insert into public.world500_runs (run_id, source_id, start_at, end_at, status, accepted, error, adapter_version)
values
    ('legacy-failed', 'fixture', '2026-12-10', '2026-12-11', 'failed', 0, 'SYNTHETIC_LEGACY_EXCEPTION', 'fixture'),
    ('legacy-partial', 'fixture', '2026-12-10', '2026-12-11', 'partial', 7, 'HTTP_600', 'fixture'),
    ('fixed', 'fixture', '2026-12-10', '2026-12-11', 'failed', 0, 'HTTP_429', 'fixture'),
    ('success', 'fixture', '2026-12-10', '2026-12-11', 'success', 9, null, 'fixture');

create temporary table fixture_original_runs as select * from public.world500_runs;

\ir ../../world_backend/migration_525_run_error_retention.sql

do $$
begin
    if (select count(*) from nexus_observation_private.world500_run_errors) <> 2
       or (select count(*) from nexus_observation_private.world500_run_errors archived
           join fixture_original_runs original using (run_id)
           where archived.error = original.error) <> 2 then
        raise exception 'Synthetic original diagnostic was not preserved exactly';
    end if;
    if (select count(*) from public.world500_runs) <> 4
       or (select count(*) from public.world500_runs run join fixture_original_runs original using (run_id)
           where (to_jsonb(run) - 'error') = (to_jsonb(original) - 'error')) <> 4 then
        raise exception 'Existing run rows or metadata changed';
    end if;
    if exists (
        select 1 from (values ('anon'), ('authenticated'), ('service_role')) as roles(name)
        where has_schema_privilege(roles.name, 'nexus_observation_private', 'USAGE')
           or has_table_privilege(roles.name, 'nexus_observation_private.world500_run_errors', 'SELECT')
    ) then
        raise exception 'Archive exposed to an API role';
    end if;
end;
$$;

set role anon;
do $$
begin
    if (select jsonb_object_agg(run_id, error) from public.world500_runs) is distinct from
       '{"legacy-failed":"COLLECTION_ERROR","legacy-partial":"PARTIAL_COVERAGE","fixed":"HTTP_429","success":null}'::jsonb then
        raise exception 'Anonymous public projection has unexpected values';
    end if;
    begin
        perform error from nexus_observation_private.world500_run_errors;
        raise exception 'Archive is readable by anon';
    exception when insufficient_privilege then
        null;
    end;
end;
$$;
reset role;

set role authenticated;
do $$
begin
    if (select count(*) from public.world500_runs) <> 4 then
        raise exception 'Authenticated public projection lost rows';
    end if;
end;
$$;
reset role;

-- Supabase's server-side role bypasses RLS but still needs table privileges.
alter role service_role bypassrls;
set role service_role;
select public.world500_log(
    '{"run_id":"new-run","source_id":"fixture","start_at":"2026-12-12","end_at":"2026-12-13",
      "status":"failed","accepted":0,"error":"NETWORK_ERROR","adapter_version":"fixture"}'
);
do $$
begin
    if (select error from public.world500_runs where run_id = 'new-run') is distinct from 'NETWORK_ERROR' then
        raise exception 'Existing collector RPC no longer accepts fixed codes';
    end if;
    begin
        update public.world500_runs set error = 'SYNTHETIC_REJECTED_DIAGNOSTIC' where run_id = 'new-run';
        raise exception 'Legacy text can enter the public table again';
    exception when check_violation then
        null;
    end;
end;
$$;
reset role;
alter role service_role nobypassrls;
drop table fixture_original_runs;
