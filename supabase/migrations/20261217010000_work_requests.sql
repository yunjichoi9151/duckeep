-- 작품 추가 요청. 관심 작품 고르기에서 찾는 작품이 없을 때 회원이 남긴다.
-- 요청한 사람의 관심 작품에는 바로 들어가고(이름으로 저장), 모두에게 보이는 작품 태그는 운영자가 확인하고 만든다.
create table public.work_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 30),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (user_id, name)
);
comment on table public.work_requests is '작품 추가 요청. resolved_at: 운영자가 작품으로 만들었거나 닫은 때';
create index work_requests_open_idx on public.work_requests (created_at) where resolved_at is null;
alter table public.work_requests enable row level security;
revoke all on public.work_requests from anon, authenticated;
grant select, insert, update on public.work_requests to authenticated;
create policy "회원이 작품 추가를 요청한다" on public.work_requests for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_active_member()));
create policy "운영자와 요청한 사람만 본다" on public.work_requests for select to authenticated
  using ((select public.is_admin()) or user_id = (select auth.uid()));
create policy "운영자만 요청을 처리한다" on public.work_requests for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- 한 사람이 하루에 너무 많이 요청하지 않게
create or replace function private.limit_work_requests()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.work_requests r where r.user_id = new.user_id and r.created_at > now() - interval '1 day') >= 10 then
    raise exception '작품 추가 요청은 하루에 10번까지 할 수 있어요';
  end if;
  return new;
end;
$$;
create trigger work_requests_limit before insert on public.work_requests for each row execute function private.limit_work_requests();
