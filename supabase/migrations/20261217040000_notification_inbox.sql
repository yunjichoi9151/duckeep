-- 알림함: 보낸 알림(아침 브리핑·10분 전·새 일정)을 회원별로 남겨 사이트에서도 다시 본다.
-- 기기에서 알림을 켜지 않은 회원도 알림함에는 쌓인다. 30일 지나면 지운다.
create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) <= 100),
  body text not null default '' check (char_length(body) <= 1000),
  url text not null default '/' check (url ~ '^/' and char_length(url) <= 300),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
comment on table public.notifications is '알림함. 서버(비밀 키)만 넣고, 회원은 자기 것을 읽고 읽음 표시만 한다';
create index notifications_user_idx on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy "자기 알림을 본다" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "자기 알림을 읽음으로 바꾼다" on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

select cron.schedule('delete-old-notifications', '37 3 * * *', $$delete from public.notifications where created_at < now() - interval '30 days'$$);
