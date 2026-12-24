-- Add a write endpoint for new Study Portal entries. Normal sync keeps its current RPC.
begin;

create function public.study_portal_additions(p_current jsonb, p_additions jsonb)
returns jsonb
language plpgsql
immutable
strict
security invoker
set search_path = ''
as $$
declare
  item record;
  merged jsonb := p_current;
begin
  if jsonb_typeof(p_current) <> 'object' or jsonb_typeof(p_additions) <> 'object' then
    raise exception 'study portal additions cannot replace existing data' using errcode = '22023';
  end if;
  for item in select key, value from jsonb_each(p_additions)
  loop
    if item.key in ('__proto__', 'constructor', 'prototype') then
      raise exception 'invalid study portal key' using errcode = '22023';
    end if;
    if merged ? item.key then
      merged := jsonb_set(merged, array[item.key],
        public.study_portal_additions(merged -> item.key, item.value), false);
    else
      merged := merged || jsonb_build_object(item.key, item.value);
    end if;
  end loop;
  return merged;
end;
$$;

create function public.study_portal_append(
  p_expected bigint, p_updated_at timestamptz, p_additions jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  original jsonb;
  merged jsonb;
begin
  if owner_id is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_expected is null or p_expected < 1 or p_updated_at is null or p_additions is null
    or jsonb_typeof(p_additions) <> 'object' or p_additions = '{}'::jsonb
    or octet_length(p_additions::text) > 4194304 then
    raise exception 'invalid study portal additions' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_each(p_additions) as item
    where item.key not in ('answers', 'records', 'dailyActivity', 'diaryStudy', 'textStudy', 'v15')
      or jsonb_typeof(item.value) <> 'object'
  ) then
    raise exception 'invalid study portal additions' using errcode = '22023';
  end if;

  select saved.payload into original
  from public.study_portal_state as saved
  where saved.user_id = owner_id
    and saved.revision = p_expected
    and saved.updated_at = p_updated_at
  for update;
  if not found then
    return jsonb_build_object('ok', false, 'conflict', true);
  end if;

  merged := public.study_portal_additions(original, p_additions);
  return public.study_portal_commit(p_expected, merged);
end;
$$;

revoke execute on function public.study_portal_additions(jsonb, jsonb) from public, anon;
revoke execute on function public.study_portal_append(bigint, timestamptz, jsonb) from public, anon;
grant execute on function public.study_portal_additions(jsonb, jsonb) to authenticated;
grant execute on function public.study_portal_append(bigint, timestamptz, jsonb) to authenticated;

commit;
