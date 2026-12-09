-- Optional AI quota migration. Apply manually after review; no observation tables touched.
begin;
create schema if not exists nexus_ai_private;
revoke all on schema nexus_ai_private from public, anon, authenticated;
create table if not exists nexus_ai_private.quota (
  owner_id uuid primary key,
  utc_day date not null,
  attempts integer not null check (attempts between 0 and 10),
  next_allowed_at timestamptz not null
);
alter table nexus_ai_private.quota enable row level security;
revoke all on nexus_ai_private.quota from public, anon, authenticated;
create or replace function public.nexus_ai_reserve_attempt(p_owner uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  t timestamptz := clock_timestamp();
  d date := (t at time zone 'UTC')::date;
  reserved boolean;
begin
  if p_owner is null then return false; end if;
  insert into nexus_ai_private.quota as q (owner_id, utc_day, attempts, next_allowed_at)
    values (p_owner, d, 1, t + interval '60 seconds')
  on conflict (owner_id) do update set
    utc_day = d,
    attempts = case when q.utc_day = d then q.attempts + 1 else 1 end,
    next_allowed_at = t + interval '60 seconds'
  where q.next_allowed_at <= t and (q.utc_day < d or (q.utc_day = d and q.attempts < 10))
  returning true into reserved;
  return coalesce(reserved, false);
end;
$$;
revoke all on function public.nexus_ai_reserve_attempt(uuid) from public, anon, authenticated;
grant execute on function public.nexus_ai_reserve_attempt(uuid) to service_role;
commit;
