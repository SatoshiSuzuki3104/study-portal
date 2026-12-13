-- Local disposable fixture only; never deploy this copy to production.
-- Study Portal 2.0 | Supabase SQL Editor で一度実行。再実行可能。既存データを消さない。
begin;
create table if not exists public.study_portal_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null check (revision >= 1),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  updated_at timestamptz not null default now()
);
create table if not exists public.study_portal_history (
  user_id uuid not null references auth.users(id) on delete cascade,
  revision bigint not null,
  payload jsonb not null,
  updated_at timestamptz not null,
  primary key (user_id,revision)
);
alter table public.study_portal_state enable row level security;
alter table public.study_portal_history enable row level security;
revoke all on public.study_portal_state, public.study_portal_history from anon, authenticated;
grant select, insert, update on public.study_portal_state to authenticated;
grant select, insert, delete on public.study_portal_history to authenticated;
drop policy if exists own_state on public.study_portal_state;
create policy own_state on public.study_portal_state for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists own_history on public.study_portal_history;
create policy own_history on public.study_portal_history for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- CAS: revisionが一致するときだけ保存。同時書込は1件だけ成功。
-- 呼出者の権限で実行し、RLSをバイパスしない。過去10版も同一トランザクションで保存。
create or replace function public.study_portal_commit(p_expected bigint,p_payload jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare uid uuid := auth.uid(); oldrow public.study_portal_state%rowtype; newrow public.study_portal_state%rowtype;
begin
  if uid is null then raise exception 'authentication required' using errcode='42501'; end if;
  if p_expected is null or p_expected < 0 or p_payload is null or jsonb_typeof(p_payload) <> 'object' or octet_length(p_payload::text) > 4194304 then
    raise exception 'invalid payload or size exceeds 4 MiB' using errcode='22023';
  end if;
  if p_expected = 0 then
    insert into public.study_portal_state(user_id,revision,payload,updated_at)
    values(uid,1,p_payload,clock_timestamp()) on conflict(user_id) do nothing returning * into newrow;
    if not found then return jsonb_build_object('ok',false,'conflict',true); end if;
  else
    select * into oldrow from public.study_portal_state where user_id=uid and revision=p_expected for update;
    if not found then return jsonb_build_object('ok',false,'conflict',true); end if;
    if oldrow.payload = p_payload then return jsonb_build_object('ok',true,'revision',oldrow.revision,'updated_at',oldrow.updated_at); end if;
    insert into public.study_portal_history(user_id,revision,payload,updated_at)
    values(uid,oldrow.revision,oldrow.payload,oldrow.updated_at) on conflict do nothing;
    update public.study_portal_state set revision=p_expected+1,payload=p_payload,updated_at=clock_timestamp()
    where user_id=uid and revision=p_expected returning * into newrow;
    delete from public.study_portal_history where user_id=uid and revision <= newrow.revision-11;
  end if;
  return jsonb_build_object('ok',true,'revision',newrow.revision,'updated_at',newrow.updated_at);
end; $$;
revoke execute on function public.study_portal_commit(bigint,jsonb) from public, anon;
grant execute on function public.study_portal_commit(bigint,jsonb) to authenticated;
commit;
