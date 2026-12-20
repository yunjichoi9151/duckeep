-- 제보자 수정 기록: 스레드로 제보한 회원이 운영자가 올린 일정을 고치면, 고치기 전 내용을 남긴다.
-- 운영자는 관리자 화면에서 확인하거나 고치기 전으로 되돌린다. 쓰기는 서버(관리 권한)만 한다.
create table public.schedule_revisions (
  id bigint generated always as identity primary key,
  schedule_id bigint not null references public.schedules(id) on delete cascade,
  editor_id uuid references auth.users(id) on delete set null,
  before jsonb not null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
comment on table public.schedule_revisions is '제보자가 고친 일정의 고치기 전 내용. 운영자가 확인하거나 되돌린다';
create index schedule_revisions_open_idx on public.schedule_revisions (created_at desc) where reviewed_at is null;
create index schedule_revisions_schedule_idx on public.schedule_revisions (schedule_id);
alter table public.schedule_revisions enable row level security;
create policy "운영자만 수정 기록을 본다" on public.schedule_revisions for select to authenticated using ((select public.is_admin()));
create policy "운영자만 수정 기록을 확인한다" on public.schedule_revisions for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
grant select, update on public.schedule_revisions to authenticated;
select cron.schedule('delete-old-schedule-revisions', '50 3 * * *', $$delete from public.schedule_revisions where reviewed_at < now() - interval '90 days'$$);
