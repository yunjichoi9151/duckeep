-- 하루 한 번 보내는 알림(아침 브리핑·반응 소식)이 배포·일시 오류로 빠져도 10분 뒤에 한 번 더 부른다.
-- 이미 보낸 사람은 push_log(briefing:날짜, reaction:날짜)로 걸러져 두 번 받지 않는다.
select cron.schedule('push-briefing-retry', '10 0 * * *', $$select private.call_push_run('briefing')$$);
select cron.schedule('push-reaction-retry', '10 11 * * *', $$select private.call_push_run('reaction')$$);
