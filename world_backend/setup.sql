-- Additive only. No modification of existing Study Portal account tables.
-- Public environmental values only. Do not send diaries, identity or precise residence.
begin;
create table if not exists public.world500_records (
 record_id text primary key, metric_id text not null, local_date date not null,
 source_id text not null, data_type text not null, location_id text not null,
 fetched_at timestamptz not null, payload jsonb not null, revision integer not null default 1,
 check (data_type in ('OBS','FCST','CALC','ANALYSIS','DERIVED'))
);
create index if not exists world500_records_day on public.world500_records(local_date,metric_id,data_type);
create table if not exists public.world500_revisions (
 record_id text not null, revision integer not null, payload jsonb not null,
 primary key(record_id,revision)
);
create table if not exists public.world500_runs (
 run_id text primary key, source_id text not null, start_at timestamptz not null,
 end_at timestamptz not null, status text not null, accepted integer not null, error text, adapter_version text not null
);
alter table public.world500_records enable row level security;
alter table public.world500_revisions enable row level security;
alter table public.world500_runs enable row level security;
revoke all on public.world500_records,public.world500_revisions,public.world500_runs from anon,authenticated;
grant select on public.world500_records,public.world500_revisions,public.world500_runs to anon,authenticated;
grant select,insert,update on public.world500_records,public.world500_revisions,public.world500_runs to service_role;
drop policy if exists world500_public_read on public.world500_records;
create policy world500_public_read on public.world500_records for select to anon,authenticated using (true);
drop policy if exists world500_public_read on public.world500_revisions;
create policy world500_public_read on public.world500_revisions for select to anon,authenticated using (true);
drop policy if exists world500_public_read on public.world500_runs;
create policy world500_public_read on public.world500_runs for select to anon,authenticated using (true);
create or replace function public.world500_ingest(p_rows jsonb) returns integer language plpgsql security invoker set search_path=public as $$
declare r jsonb; oldrow public.world500_records%rowtype; n integer:=0;
begin
 if jsonb_typeof(p_rows)<>'array' or jsonb_array_length(p_rows)>100 then raise exception 'Invalid batch'; end if;
 for r in select value from jsonb_array_elements(p_rows) loop
  perform pg_advisory_xact_lock(hashtextextended(r->>'record_id',0));
  select * into oldrow from public.world500_records where record_id=r->>'record_id';
  if not found then
   insert into public.world500_records(record_id,metric_id,local_date,source_id,data_type,location_id,fetched_at,payload)
    values(r->>'record_id',r->>'metric_id',(r->>'local_date')::date,r->>'source_id',r->>'data_type',r->>'location_id',(r->>'fetched_at')::timestamptz,r); n:=n+1;
  elsif oldrow.fetched_at <= (r->>'fetched_at')::timestamptz and (oldrow.payload - 'fetched_at' - 'raw_hash' - 'source_url') is distinct from (r - 'fetched_at' - 'raw_hash' - 'source_url') then
   insert into public.world500_revisions values(oldrow.record_id,oldrow.revision,oldrow.payload) on conflict do nothing;
   update public.world500_records set payload=r,revision=oldrow.revision+1,fetched_at=(r->>'fetched_at')::timestamptz where record_id=oldrow.record_id;n:=n+1;
  end if;
 end loop;return n;
end $$;
create or replace function public.world500_log(p_run jsonb) returns void language sql security invoker set search_path=public as $$
 insert into public.world500_runs(run_id,source_id,start_at,end_at,status,accepted,error,adapter_version) values(p_run->>'run_id',p_run->>'source_id',(p_run->>'start_at')::timestamptz,(p_run->>'end_at')::timestamptz,p_run->>'status',(p_run->>'accepted')::integer,p_run->>'error',p_run->>'adapter_version') on conflict(run_id) do nothing;
$$;
revoke all on function public.world500_ingest(jsonb),public.world500_log(jsonb) from public,anon,authenticated;
grant execute on function public.world500_ingest(jsonb),public.world500_log(jsonb) to service_role;
commit;
