-- Run only in a disposable Supabase staging database after applying the migration.
-- All synthetic data is rolled back. No production account or credential is used.
begin;
insert into auth.users (id) values
 ('00000000-0000-4000-8000-0000000000a1'),
 ('00000000-0000-4000-8000-0000000000b2');
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000a1', true);
select public.nexus_phone_steps_pair(encode(sha256(convert_to(repeat('a', 64), 'UTF8')), 'hex'));
reset role;
set local role anon;
do $$
declare today date := (now() at time zone 'Asia/Tokyo')::date;
begin
  if has_function_privilege('public.nexus_phone_steps_read()', 'EXECUTE') or
     has_table_privilege('public.nexus_phone_step_totals', 'SELECT') then
    raise exception 'anonymous read access';
  end if;
  if public.nexus_phone_steps_receive(repeat('a',64), true) <> '{"ok":true,"test":true}'::jsonb then
    raise exception 'test failed';
  end if;
  perform public.nexus_phone_steps_receive(repeat('a',64), false, today, 0);
  perform public.nexus_phone_steps_receive(repeat('a',64), false, today, 100);
  perform public.nexus_phone_steps_receive(repeat('a',64), false, today, 100);
  begin
    perform public.nexus_phone_steps_receive(repeat('a',64), false, today, 10);
    raise exception 'decrease accepted' using errcode = 'XX000';
  exception when raise_exception then null;
  end;
  begin
    perform public.nexus_phone_steps_receive(repeat('b',64), false, today, 100);
    raise exception 'wrong token accepted';
  exception when invalid_authorization_specification then null;
  end;
end;
$$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000b2', true);
do $$
begin
  if jsonb_array_length(public.nexus_phone_steps_read()->'totals') <> 0 then
    raise exception 'cross-account data exposed';
  end if;
end;
$$;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000a1', true);
do $$
declare result jsonb := public.nexus_phone_steps_read();
begin
  if jsonb_array_length(result->'totals') <> 1 or
     (result->'totals'->0->>'steps')::integer <> 100 then
    raise exception 'duplicate or decrease corrupted daily total';
  end if;
end;
$$;
select public.nexus_phone_steps_revoke();
reset role;
set local role anon;
do $$
begin
  begin
    perform public.nexus_phone_steps_receive(repeat('a',64), true);
    raise exception 'revoked token accepted';
  exception when invalid_authorization_specification then null;
  end;
end;
$$;
reset role;
rollback;
