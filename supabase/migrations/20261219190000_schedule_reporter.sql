-- 일정 제보자: 운영자가 다른 사람에게 제보받아 올린 일정에 그 사람의 스레드 아이디를 적는다.
--   그 아이디로 스레드 인증을 마친 회원이 생기면(지금 있든 나중에 가입하든) 그 일정의 깃털이 제보자에게 간다:
--   일정 1개당 10(하루 한도와 따로) + 다른 회원이 그 일정을 저장할 때마다 2. 올린 운영자 계정에는 셈하지 않는다.
--   제보자 칸은 운영자 회원 계정과 관리자만 적을 수 있다.
alter table public.schedules
  add column reporter_handle text
  check (reporter_handle is null or reporter_handle ~ '^[a-z0-9._]{1,30}$');
create index schedules_reporter_handle_idx on public.schedules (reporter_handle) where reporter_handle is not null;
comment on column public.schedules.reporter_handle is '제보자 스레드 아이디(소문자, @ 없이). 인증한 회원과 이어지면 깃털이 그 회원에게 간다';

create or replace function private.guard_member_schedule()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or (select public.is_admin()) or pg_trigger_depth() > 1 then
    return new;
  end if;
  if cardinality(new.image_paths) > 10 then
    raise exception '사진은 10장까지 올릴 수 있어요';
  end if;
  if exists (select 1 from unnest(new.image_paths) p where p not like ('members/' || new.author_id::text || '/%')) then
    raise exception '사진 경로가 올바르지 않아요';
  end if;
  if tg_op = 'INSERT' then
    if not private.is_operator_member() and (select count(*) from public.schedules s
        where s.author_id = new.author_id and s.created_at > now() - interval '1 day') >= 30 then
      raise exception '일정은 하루에 30개까지 올릴 수 있어요';
    end if;
    if not private.is_operator_member() then
      new.reporter_handle := null;
    end if;
    new.moderated_at := null;
    new.post_id := null;
  else
    if new.moderated_at is distinct from old.moderated_at or new.author_id is distinct from old.author_id then
      raise exception '바꿀 수 없는 칸이에요';
    end if;
    if new.reporter_handle is distinct from old.reporter_handle and not private.is_operator_member() then
      raise exception '바꿀 수 없는 칸이에요';
    end if;
    if old.moderated_at is not null and new.status = 'published' then
      raise exception '가려진 일정은 다시 공개할 수 없어요';
    end if;
    new.post_id := old.post_id;
  end if;
  return new;
end;
$$;

create or replace function public.member_feathers(p_user uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select lower(p.threads_handle) as handle from public.profiles p where p.id = p_user
  ),
  posts as (
    select (sc.created_at at time zone 'Asia/Seoul')::date as day, 10 as pts
      from public.schedules sc
      where sc.author_id = p_user and sc.reporter_handle is null and sc.status = 'published' and sc.moderated_at is null
    union all
    select (b.created_at at time zone 'Asia/Seoul')::date, 8
      from public.brags b where b.author_id = p_user and b.status = 'published' and b.moderated_at is null
    union all
    select (n.created_at at time zone 'Asia/Seoul')::date, 3
      from public.schedule_notes n where n.author_id = p_user and n.moderated_at is null
  ),
  per_day as (select least(sum(pts), 50) as pts from posts group by day),
  mine as (
    -- 깃털이 이 회원에게 가는 공개 일정: 제보자가 없으면 올린 사람, 있으면 그 아이디로 인증한 제보자
    select sc.id, sc.reporter_handle is not null as reported
      from public.schedules sc
      where sc.status = 'published' and sc.moderated_at is null
        and ((sc.reporter_handle is null and sc.author_id = p_user)
          or (sc.reporter_handle is not null and sc.reporter_handle = (select handle from me)))
  )
  select (
    coalesce((select sum(pts) from per_day), 0)
    + 10 * (select count(*) from mine where reported)
    + 2 * (select count(*) from public.member_saves s
        join mine on s.ref ~ '^[0-9]+$' and mine.id = s.ref::bigint
        where s.kind = 'schedule' and s.user_id <> p_user)
    + 2 * (select count(*) from public.likes l
        join public.brags b on b.id = l.target_id
        where l.target_kind = 'brag' and l.user_id <> p_user
          and b.author_id = p_user and b.status = 'published' and b.moderated_at is null)
  )::integer;
$$;

-- 여러 회원의 깃털 + 운영자 계정 여부(운영자는 단계 대신 운영자 오리로 보인다). 한 번에 100명까지
drop function public.member_feather_counts(uuid[]);
create function public.member_feather_counts(p_users uuid[])
returns table (user_id uuid, feathers integer, operator boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select u, public.member_feathers(u), coalesce((select p.is_operator from public.profiles p where p.id = u), false)
    from unnest(p_users[1:100]) as u;
$$;
grant execute on function public.member_feather_counts(uuid[]) to anon, authenticated;
