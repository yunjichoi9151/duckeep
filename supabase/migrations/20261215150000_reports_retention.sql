-- 처리한 신고는 1년 뒤 지운다(개인정보 처리방침 3. 보관 기간). 매일 새벽 4시 10분(서울)
select cron.schedule('delete-old-reports', '10 19 * * *', $$delete from public.reports where resolved_at < now() - interval '1 year'$$);
