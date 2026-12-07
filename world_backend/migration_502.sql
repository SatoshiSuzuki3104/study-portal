-- Run only after setup.sql. Additive; old private/public data unchanged.
begin;
create table if not exists public.world502_backfill_jobs (
 source_id text not null, adapter_version text not null, local_date date not null,
 state text not null default 'pending' check(state in ('pending','running','success','retry','blocked')),
 due_at timestamptz not null default now(), attempted_at timestamptz, next_retry_at timestamptz,
 lock_until timestamptz, run_id text, attempts integer not null default 0,
 accepted integer not null default 0, error text,
 primary key(source_id,adapter_version,local_date)
);
create index if not exists world502_jobs_due on public.world502_backfill_jobs(state,next_retry_at,local_date);
alter table public.world502_backfill_jobs enable row level security;
revoke all on public.world502_backfill_jobs from public,anon,authenticated;
grant select on public.world502_backfill_jobs to anon,authenticated;
grant select,insert,update on public.world502_backfill_jobs to service_role;
drop policy if exists world502_jobs_read on public.world502_backfill_jobs;
create policy world502_jobs_read on public.world502_backfill_jobs for select to anon,authenticated using(true);
create or replace function public.world502_enqueue(p_source text,p_version text,p_start date,p_end date) returns void language plpgsql security invoker set search_path=public as $$
begin
 if p_source not in ('om_archive','om_hourly_archive','om_cities_archive','usgs') or p_end<p_start or p_end-p_start>364 or length(p_version)>64 then raise exception 'invalid backfill scope';end if;
 insert into public.world502_backfill_jobs(source_id,adapter_version,local_date) select p_source,p_version,d::date from generate_series(p_start::timestamp,p_end::timestamp,interval '1 day') d on conflict do nothing;
end $$;
create or replace function public.world502_claim(p_source text,p_version text,p_run text,p_limit integer) returns setof public.world502_backfill_jobs language sql security invoker set search_path=public as $$
 with next as (select source_id,adapter_version,local_date from public.world502_backfill_jobs where source_id=p_source and adapter_version=p_version and ((state in ('pending','retry') and coalesce(next_retry_at,due_at)<=now()) or (state='running' and lock_until<now())) order by local_date desc limit greatest(1,least(7,p_limit)) for update skip locked)
 update public.world502_backfill_jobs j set state='running',attempted_at=now(),lock_until=now()+interval '20 minutes',run_id=p_run,attempts=j.attempts+1 from next n where (j.source_id,j.adapter_version,j.local_date)=(n.source_id,n.adapter_version,n.local_date) returning j.*;
$$;
create or replace function public.world502_finish(p_source text,p_version text,p_run text,p_date date,p_state text,p_accepted integer,p_error text) returns void language plpgsql security invoker set search_path=public as $$
begin
 if p_state not in ('success','retry','blocked') or p_accepted<0 then raise exception 'invalid job result';end if;
 update public.world502_backfill_jobs set state=p_state,accepted=p_accepted,error=left(p_error,180),lock_until=null,next_retry_at=case when p_state='retry' then now()+case when attempts=1 then interval '5 minutes' when attempts=2 then interval '30 minutes' else interval '2 hours' end else null end where source_id=p_source and adapter_version=p_version and local_date=p_date and run_id=p_run and state='running';
end $$;
revoke all on function public.world502_enqueue(text,text,date,date),public.world502_claim(text,text,text,integer),public.world502_finish(text,text,text,date,text,integer,text) from public,anon,authenticated;
grant execute on function public.world502_enqueue(text,text,date,date),public.world502_claim(text,text,text,integer),public.world502_finish(text,text,text,date,text,integer,text) to service_role;
commit;
