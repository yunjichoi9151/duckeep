-- 이름 공개를 허락한 제보자(협업 계정 등). 여기 있는 스레드 아이디는 덕킵에 가입하지 않아도 일정에 제보자로 보인다.
-- 허락받지 않은 제보자 아이디는 지금처럼 공개하지 않는다(인증한 회원만 보인다).
create table public.reporter_credits (
  handle text primary key check (handle = lower(handle)),
  created_at timestamptz not null default now()
);
comment on table public.reporter_credits is '이름 공개를 허락한 제보자 스레드 아이디. 가입하지 않아도 일정에 아이디가 제보자로 보인다';
alter table public.reporter_credits enable row level security;
create policy "운영자만 공개 허락 목록을 본다" on public.reporter_credits for select to authenticated using ((select public.is_admin()));
create policy "운영자만 공개 허락을 넣는다" on public.reporter_credits for insert to authenticated with check ((select public.is_admin()));
create policy "운영자만 공개 허락을 뺀다" on public.reporter_credits for delete to authenticated using ((select public.is_admin()));
grant select, insert, delete on public.reporter_credits to authenticated;

create or replace function public.schedule_reporter_public(p_schedule bigint)
returns text
language sql
stable security definer
set search_path to ''
as $$
  select r.handle
    from public.schedule_reporters r
    join public.reporter_credits c on c.handle = r.handle
    join public.schedules sc on sc.id = r.schedule_id and sc.status = 'published' and sc.moderated_at is null
    where r.schedule_id = p_schedule
    limit 1;
$$;
revoke all on function public.schedule_reporter_public(bigint) from public;
grant execute on function public.schedule_reporter_public(bigint) to anon, authenticated;
