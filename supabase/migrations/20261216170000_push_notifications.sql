-- 웹 알림(Web Push). 로그인한 회원이 기기마다 알림을 켠다.
--   아침 브리핑(매일 9시): 오늘 열리는 하루짜리 일정, 기간이 긴 일정은 오픈 날·마감 날만
--   10분 전 알림: 시작 시각이 있는 하루짜리 일정(티켓팅·선착순 등)
-- 대상은 그 회원이 최애로 즐겨찾기한 태그(member_saves kind=tag)와 저장한 일정(kind=schedule).
-- 보내는 일은 웹 서버(/api/push/run)가 하고, 여기서는 정해진 때에 그 주소를 부른다.

-- 기기별 알림 주소. 웹 서버가 비밀 키로만 읽고 쓴다(정책 없음)
create table public.push_subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  device text not null default 'other' check (device in ('android', 'ios', 'desktop', 'other')),
  created_at timestamptz not null default now(),
  last_sent_at timestamptz
);
comment on table public.push_subscriptions is '웹 알림 받을 기기. 알림을 끄거나 탈퇴하면 지운다. 브라우저가 만료라고 알리면(404·410) 보낼 때 지운다';
create index push_subscriptions_user_id_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;

-- 회원별 알림 종류 켜기·끄기. 없으면 모두 켠 것으로 본다
create table public.notification_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  briefing boolean not null default true,
  soon boolean not null default true,
  updated_at timestamptz not null default now()
);
comment on table public.notification_settings is '알림 종류: briefing(아침 브리핑), soon(10분 전)';
alter table public.notification_settings enable row level security;
grant select, insert, update on public.notification_settings to authenticated;
create policy "내 알림 설정만 본다" on public.notification_settings for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "내 알림 설정만 만든다" on public.notification_settings for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "내 알림 설정만 고친다" on public.notification_settings for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create trigger notification_settings_set_updated_at before update on public.notification_settings
  for each row execute function private.set_updated_at();

-- 같은 알림을 두 번 보내지 않도록 남기는 기록(예: briefing:2026-12-16, soon:123:2026-12-16). 일주일 뒤 지운다
create table public.push_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null check (char_length(key) <= 100),
  sent_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.push_log enable row level security;
revoke all on public.push_log from anon, authenticated;
select cron.schedule('delete-old-push-log', '23 3 * * *', $$delete from public.push_log where sent_at < now() - interval '7 days'$$);

-- 홈 화면 앱 로그인 번호는 직접 옮겨 적어야 해서 5분까지 둔다(app_login_codes 기본은 2분)
comment on table public.app_login_codes is '앱·홈 화면 앱 로그인 일회용 코드. 해시만 저장하고 한 번 쓰면 지운다';

-- 정해진 때에 웹 서버를 부른다. 비밀값은 Vault의 push_cron_secret(웹 서버 PUSH_CRON_SECRET과 같은 값)
create extension if not exists pg_net with schema extensions;

create or replace function private.call_push_run(task text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  secret text;
begin
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'push_cron_secret';
  if secret is null then
    return; -- 아직 설정 전이면 아무것도 하지 않는다
  end if;
  perform net.http_post(
    url := 'https://www.duckeep.com/api/push/run?task=' || task,
    headers := jsonb_build_object('Authorization', 'Bearer ' || secret, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
end;
$$;
revoke all on function private.call_push_run(text) from public, anon, authenticated;

-- 아침 브리핑: 한국 시간 9시(UTC 0시)
select cron.schedule('push-briefing', '0 0 * * *', $$select private.call_push_run('briefing')$$);
-- 10분 전 알림: 5분마다 10~15분 뒤에 시작하는 일정을 찾는다
select cron.schedule('push-soon', '*/5 * * * *', $$select private.call_push_run('soon')$$);
