-- 새 일정 알림(관심 작품에 새 일정이 공개되면 알림).
--   5분마다 확인해 새로 공개된 일정을 회원별로 한 통에 묶어 보낸다. 한 번 보낸 뒤 30분은 쉬고 그동안 쌓인 것을 다음에 묶는다.
--   밤 10시~아침 9시 5분에는 보내지 않고, 그사이 공개된 일정은 아침 브리핑에 "새 일정"으로 넣는다.
alter table public.notification_settings add column fresh boolean not null default true;
comment on table public.notification_settings is '알림 종류: briefing(아침 브리핑), soon(10분 전), fresh(관심 작품 새 일정)';

select cron.schedule('push-fresh', '*/5 * * * *', $$select private.call_push_run('fresh')$$);
