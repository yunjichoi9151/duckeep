-- 여러 회원의 깃털을 한 번에(실시간 소식·후기·자랑글의 글쓴이 단계 표시용). 한 번에 100명까지
create or replace function public.member_feather_counts(p_users uuid[])
returns table (user_id uuid, feathers integer)
language sql
stable
security definer
set search_path = ''
as $$
  select u, public.member_feathers(u) from unnest(p_users[1:100]) as u;
$$;
grant execute on function public.member_feather_counts(uuid[]) to anon, authenticated;
