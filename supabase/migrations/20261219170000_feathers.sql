-- 깃털: 회원이 올린 글에 다른 회원이 보낸 반응의 수(프로필에 단계와 함께 보인다).
--   내 공개 일정을 다른 회원이 저장(계정 저장) +1, 내 공개 자랑글에 다른 회원이 좋아요 +1. 가려진 글·내가 누른 것은 세지 않는다.
--   숫자만 돌려주므로 누가 저장했는지는 드러나지 않는다.
create or replace function public.member_feathers(p_user uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case when coalesce((select p.is_operator from public.profiles p where p.id = p_user), false) then 0 else (
    (select count(*) from public.member_saves s
      join public.schedules sc on s.ref ~ '^[0-9]+$' and sc.id = s.ref::bigint
      where s.kind = 'schedule' and s.user_id <> p_user
        and sc.author_id = p_user and sc.status = 'published' and sc.moderated_at is null)
    +
    (select count(*) from public.likes l
      join public.brags b on b.id = l.target_id
      where l.target_kind = 'brag' and l.user_id <> p_user
        and b.author_id = p_user and b.status = 'published' and b.moderated_at is null)
  )::integer end;
$$;
grant execute on function public.member_feathers(uuid) to anon, authenticated;

-- 반응 알림(하루 한 번, 내 글에 새로 온 저장·좋아요를 묶어 알림함에)
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('briefing', 'soon', 'fresh', 'operator', 'reaction', 'other'));

-- 매일 20시(서울) = 11시(UTC)
select cron.schedule('push-reaction', '0 11 * * *', $$select private.call_push_run('reaction')$$);
