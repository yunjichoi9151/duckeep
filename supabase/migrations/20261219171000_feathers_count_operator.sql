-- 운영자 계정도 깃털을 센다(순위표가 없어서 뺄 이유가 없고, 빼면 운영자 프로필이 늘 '알'로 보인다)
create or replace function public.member_feathers(p_user uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select (
    (select count(*) from public.member_saves s
      join public.schedules sc on s.ref ~ '^[0-9]+$' and sc.id = s.ref::bigint
      where s.kind = 'schedule' and s.user_id <> p_user
        and sc.author_id = p_user and sc.status = 'published' and sc.moderated_at is null)
    +
    (select count(*) from public.likes l
      join public.brags b on b.id = l.target_id
      where l.target_kind = 'brag' and l.user_id <> p_user
        and b.author_id = p_user and b.status = 'published' and b.moderated_at is null)
  )::integer;
$$;
