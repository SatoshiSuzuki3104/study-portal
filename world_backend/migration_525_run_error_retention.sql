-- Manual migration after approval. Run as the project database owner.
-- Keep legacy error text in an owner-only schema. Preserve the public REST table
-- and RPC, including run identifiers and the nullable text error column.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

create schema nexus_observation_private;
revoke all on schema nexus_observation_private from public, anon, authenticated, service_role;
create table nexus_observation_private.world500_run_errors (
    run_id text primary key,
    error text not null
);
alter table nexus_observation_private.world500_run_errors enable row level security;
revoke all on nexus_observation_private.world500_run_errors
    from public, anon, authenticated, service_role;

lock table public.world500_runs in access exclusive mode;

with archived as (
    insert into nexus_observation_private.world500_run_errors (run_id, error)
    select run_id, error
    from public.world500_runs
    where error is not null
      and error not in ('TIMEOUT', 'NETWORK_ERROR', 'INVALID_DATA', 'COLLECTION_ERROR', 'PARTIAL_COVERAGE')
      and error !~ '^HTTP_[1-5][0-9]{2}$'
    returning run_id
)
update public.world500_runs as run
set error = case when run.status = 'partial' then 'PARTIAL_COVERAGE' else 'COLLECTION_ERROR' end
from archived
where run.run_id = archived.run_id;

alter table public.world500_runs add constraint world500_runs_public_error_code
    check (
        error is null
        or error in ('TIMEOUT', 'NETWORK_ERROR', 'INVALID_DATA', 'COLLECTION_ERROR', 'PARTIAL_COVERAGE')
        or error ~ '^HTTP_[1-5][0-9]{2}$'
    );

commit;
