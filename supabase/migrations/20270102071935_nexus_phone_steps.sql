-- Opt-in, isolated from study snapshots. Apply only after staging verification.
begin;
create table public.nexus_phone_step_links (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  token_hash text unique,
  last_received timestamptz,
  revision bigint not null default 0,
  check (token_hash is null or token_hash ~ '^[0-9a-f]{64}$')
);
create table public.nexus_phone_step_totals (
  owner_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  steps integer not null check (steps between 0 and 1000000),
  updated timestamptz not null default now(),
  revision bigint not null default 0,
  primary key (owner_id, day)
);
alter table public.nexus_phone_step_links enable row level security;
alter table public.nexus_phone_step_totals enable row level security;
revoke all on public.nexus_phone_step_links, public.nexus_phone_step_totals from public, anon, authenticated;

-- One active writer per account. Re-pairing/revoking never deletes totals.
create function public.nexus_phone_steps_pair(p_token_hash text)
returns void language plpgsql security definer set search_path = '' as $$
declare owner uuid := auth.uid();
begin
  if owner is null or p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid pairing';
  end if;
  insert into public.nexus_phone_step_links(owner_id, token_hash)
  values (owner, p_token_hash)
  on conflict (owner_id) do update set token_hash = excluded.token_hash;
end;
$$;
create function public.nexus_phone_steps_revoke()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  update public.nexus_phone_step_links set token_hash = null where owner_id = auth.uid();
end;
$$;

-- The shortcut uses only the public project key and the write-only random token.
-- Lock the link row so rotation/revocation and writes are serialized.
create function public.nexus_phone_steps_receive(
  p_token text, p_test boolean, p_date date default null, p_steps integer default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare owner uuid;
previous integer;
next_revision bigint;
today date := (now() at time zone 'Asia/Tokyo')::date;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' or p_test is null then
    raise exception 'invalid credentials' using errcode = '28000';
  end if;
  select owner_id into owner from public.nexus_phone_step_links
    where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') for update;
  if owner is null then raise exception 'invalid credentials' using errcode = '28000'; end if;
  if p_test then
    if p_date is not null or p_steps is not null then raise exception 'test must not include steps'; end if;
    return jsonb_build_object('ok', true, 'test', true);
  end if;
  if p_date is null or p_date < today - 7 or p_date > today or
     p_steps is null or p_steps < 0 or p_steps > 1000000 then
    raise exception 'invalid daily total';
  end if;
  select steps into previous from public.nexus_phone_step_totals
    where owner_id = owner and day = p_date;
  if previous > p_steps then raise exception 'daily total decreased'; end if;
  if previous is distinct from p_steps then
    update public.nexus_phone_step_links set revision = revision + 1
      where owner_id = owner returning revision into next_revision;
    insert into public.nexus_phone_step_totals(owner_id, day, steps, revision)
    values (owner, p_date, p_steps, next_revision)
    on conflict (owner_id, day) do update
      set steps = excluded.steps, updated = now(), revision = excluded.revision;
  end if;
  update public.nexus_phone_step_links set last_received = now() where owner_id = owner;
  return jsonb_build_object('ok', true, 'test', false);
end;
$$;

-- Stable MVCC snapshot: the cursor and changed rows are read from the same revision.
-- The automatic view is at most 124 JST days (the four-month chart plus margin).
-- Older records remain stored and can be retrieved one explicitly requested month at a time.
create function public.nexus_phone_steps_read(
  p_after bigint default null, p_month date default null
) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare owner uuid := auth.uid();
today date := (now() at time zone 'Asia/Tokyo')::date;
current_revision bigint;
begin
  if owner is null then raise exception 'login required'; end if;
  select coalesce((select revision from public.nexus_phone_step_links where owner_id = owner), 0)
    into current_revision;
  if p_after is not null and (p_after < 0 or p_after > current_revision) then
    raise exception 'invalid revision';
  end if;
  if p_month is not null and
    (p_after is not null or p_month > today or p_month <> date_trunc('month', p_month)::date) then
    raise exception 'invalid archive month';
  end if;
  return jsonb_build_object(
    'linked', coalesce((select token_hash is not null from public.nexus_phone_step_links where owner_id = owner), false),
    'lastReceived', (select last_received from public.nexus_phone_step_links where owner_id = owner),
    'revision', current_revision,
    'totals', coalesce((select jsonb_agg(jsonb_build_object('date', day, 'steps', steps, 'updated', updated) order by day)
      from public.nexus_phone_step_totals
      where owner_id = owner and day <= today and
        ((p_month is null and day >= today - 123 and (p_after is null or revision > p_after)) or
         (p_month is not null and day >= p_month and day < (p_month + interval '1 month')::date))),
      '[]'::jsonb)
  );
end;
$$;

revoke all on function public.nexus_phone_steps_pair(text), public.nexus_phone_steps_revoke(), public.nexus_phone_steps_read(bigint, date), public.nexus_phone_steps_receive(text, boolean, date, integer) from public, anon, authenticated;
grant execute on function public.nexus_phone_steps_pair(text), public.nexus_phone_steps_revoke(), public.nexus_phone_steps_read(bigint, date) to authenticated;
grant execute on function public.nexus_phone_steps_receive(text, boolean, date, integer) to anon, authenticated;
commit;
