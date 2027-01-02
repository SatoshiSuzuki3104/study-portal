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
do $$
declare d date := (now() at time zone 'Asia/Tokyo')::date;
begin
  perform public.nexus_phone_steps_receive(repeat('a',64),false,d,600);
  perform public.nexus_phone_steps_receive(repeat('a',64),d,100,200,300);
  perform public.nexus_phone_steps_receive(repeat('a',64),d,100,200,300);
  perform public.nexus_phone_steps_receive(repeat('a',64),false,d,600);
  begin
    perform public.nexus_phone_steps_receive(repeat('a',64),d,100,-1,501);
    raise exception 'negative accepted' using errcode='XX000';
  exception when raise_exception then null;
  end;
end;
$$;
reset role;
set local role authenticated;
do $$
declare r jsonb := public.nexus_phone_steps_read(1,null);
begin
  if (r->>'revision')::int is distinct from 2 or
    r#>'{totals,0,periods}' is distinct from '[100,200,300]'::jsonb then
    raise exception 'incorrect delta %',r;
  end if;
  perform public.nexus_phone_steps_receive(repeat('a',64),false,(now() at time zone 'Asia/Tokyo')::date,700);
  if public.nexus_phone_steps_read()#>>'{totals,0,periods}' is not null then
    raise exception 'stale parts';
  end if;
end;
$$;
rollback;
