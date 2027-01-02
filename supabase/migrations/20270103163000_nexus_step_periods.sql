begin;
alter table public.nexus_phone_step_totals add column periods integer[],
  add constraint nexus_step_parts_valid check (periods is null or
    (array_dims(periods) is not distinct from '[1:3]' and array_position(periods,null) is null
    and 0 <= all(periods) and steps = periods[1]::bigint + periods[2] + periods[3]));

-- A larger legacy total invalidates the breakdown. Same-value retries preserve it.
create or replace function public.nexus_phone_steps_receive(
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
      set periods = null, steps = excluded.steps, updated = now(), revision = excluded.revision;
  end if;
  update public.nexus_phone_step_links set last_received = now() where owner_id = owner;
  return jsonb_build_object('ok', true, 'test', false);
end;
$$;

-- Stable MVCC snapshot: the cursor and changed rows are read from the same revision.
-- The automatic view is at most 124 JST days (the four-month chart plus margin).
-- Older records remain stored and can be retrieved one explicitly requested month at a time.
create or replace function public.nexus_phone_steps_read(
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
    'totals', coalesce((select jsonb_agg(jsonb_build_object('date', day, 'steps', steps, 'updated', updated, 'periods', periods) order by day)
      from public.nexus_phone_step_totals
      where owner_id = owner and day <= today and
        ((p_month is null and day >= today - 123 and (p_after is null or revision > p_after)) or
         (p_month is not null and day >= p_month and day < (p_month + interval '1 month')::date))),
      '[]'::jsonb)
  );
end;
$$;


-- PostgREST selects by the distinct JSON keys. The existing four-argument
-- function authenticates, locks this account and rejects stale lower totals.
create function public.nexus_phone_steps_receive(
  p_token text, p_date date, p_morning integer, p_afternoon integer, p_night integer
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  parts integer[] := array[p_morning,p_afternoon,p_night];
  total bigint := p_morning::bigint + p_afternoon + p_night;
  owner uuid;
  new_revision bigint;
begin
  if total is null or total > 1000000 or 0 > any(parts) then
    raise exception 'invalid step periods';
  end if;
  perform public.nexus_phone_steps_receive(p_token,false,p_date,total::integer);
  select owner_id into strict owner from public.nexus_phone_step_links
    where token_hash = encode(sha256(convert_to(p_token,'UTF8')), 'hex');
  if exists (select 1 from public.nexus_phone_step_totals
    where owner_id=owner and day=p_date and periods is distinct from parts) then
    update public.nexus_phone_step_links set revision=revision+1
      where owner_id=owner returning revision into new_revision;
    update public.nexus_phone_step_totals set periods=parts, revision=new_revision, updated=now()
      where owner_id=owner and day=p_date;
  end if;
  return jsonb_build_object('ok',true,'test',false);
end;
$$;
revoke all on function public.nexus_phone_steps_receive(text,date,integer,integer,integer) from public,anon,authenticated;
grant execute on function public.nexus_phone_steps_receive(text,date,integer,integer,integer) to anon,authenticated;
commit;
