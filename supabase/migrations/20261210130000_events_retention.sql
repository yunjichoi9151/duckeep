-- 방문·클릭·검색 기록은 1년만 보관한다(/privacy "보관 기간"과 짝).
-- 매일 새벽 4시(서울, UTC 19시)에 1년 지난 기록을 지운다.
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'delete-old-events',
  '0 19 * * *',
  $$delete from public.events where created_at < now() - interval '1 year'$$
);
