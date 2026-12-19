-- 깃털에 글 올리기를 더한다. 글: 일정 10 · 자랑·추천템 8 · 실시간 소식·후기 3(서울 날짜로 하루 50개까지).
-- 반응: 다른 회원이 내 일정을 저장 2 · 내 자랑글에 좋아요 2. 공개 중이고 가려지지 않은 글만 센다(지우거나 가리면 빠진다).
create or replace function public.member_feathers(p_user uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  with posts as (
    select (sc.created_at at time zone 'Asia/Seoul')::date as day, 10 as pts
      from public.schedules sc where sc.author_id = p_user and sc.status = 'published' and sc.moderated_at is null
    union all
    select (b.created_at at time zone 'Asia/Seoul')::date, 8
      from public.brags b where b.author_id = p_user and b.status = 'published' and b.moderated_at is null
    union all
    select (n.created_at at time zone 'Asia/Seoul')::date, 3
      from public.schedule_notes n where n.author_id = p_user and n.moderated_at is null
  ),
  per_day as (select least(sum(pts), 50) as pts from posts group by day)
  select (
    coalesce((select sum(pts) from per_day), 0)
    + 2 * (select count(*) from public.member_saves s
        join public.schedules sc on s.ref ~ '^[0-9]+$' and sc.id = s.ref::bigint
        where s.kind = 'schedule' and s.user_id <> p_user
          and sc.author_id = p_user and sc.status = 'published' and sc.moderated_at is null)
    + 2 * (select count(*) from public.likes l
        join public.brags b on b.id = l.target_id
        where l.target_kind = 'brag' and l.user_id <> p_user
          and b.author_id = p_user and b.status = 'published' and b.moderated_at is null)
  )::integer;
$$;
