-- 제보자 스레드 아이디를 일정 표(공개로 읽힘)에서 따로 떼어 낸다.
-- schedules는 공개 일정을 누구나 API로 읽을 수 있어서, 아직 가입하지 않은 제보자의 아이디까지 보였다.
-- 이제 schedule_reporters에만 두고: 관리자만 읽고 쓰며(운영자 회원 계정은 서버가 관리 권한으로 대신 쓴다),
-- 공개 화면은 '그 아이디로 인증한 회원 id'만 돌려주는 함수(schedule_reporter_member)로 본다.
create table public.schedule_reporters (
  schedule_id bigint primary key references public.schedules (id) on delete cascade,
  handle text not null check (handle ~ '^[a-z0-9._]{1,30}$'),
  created_at timestamptz not null default now()
);
create index schedule_reporters_handle_idx on public.schedule_reporters (handle);
comment on table public.schedule_reporters is '일정 제보자 스레드 아이디(소문자, @ 없이). 관리자만 읽는다. 인증한 회원과 이어지면 깃털이 그 회원에게 간다';
alter table public.schedule_reporters enable row level security;
create policy "관리자만 본다" on public.schedule_reporters for select to authenticated using ((select public.is_admin()));
create policy "관리자만 넣는다" on public.schedule_reporters for insert to authenticated with check ((select public.is_admin()));
create policy "관리자만 고친다" on public.schedule_reporters for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "관리자만 지운다" on public.schedule_reporters for delete to authenticated using ((select public.is_admin()));

insert into public.schedule_reporters (schedule_id, handle)
  select id, reporter_handle from public.schedules where reporter_handle is not null;

-- 회원 일정 지킴이에서 제보자 칸 처리를 뺀다(칸이 없어졌다)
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
    new.moderated_at := null;
    new.post_id := null;
  else
    if new.moderated_at is distinct from old.moderated_at or new.author_id is distinct from old.author_id then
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
      where sc.author_id = p_user and sc.status = 'published' and sc.moderated_at is null
        and not exists (select 1 from public.schedule_reporters r where r.schedule_id = sc.id)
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
    select sc.id, r.handle is not null as reported
      from public.schedules sc
      left join public.schedule_reporters r on r.schedule_id = sc.id
      where sc.status = 'published' and sc.moderated_at is null
        and ((r.handle is null and sc.author_id = p_user)
          or (r.handle is not null and r.handle = (select handle from me)))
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

-- 공개 일정의 제보자가 덕킵 회원(그 스레드 아이디로 인증)이면 그 회원 id, 아니면 null. 아이디 자체는 돌려주지 않는다
create or replace function public.schedule_reporter_member(p_schedule bigint)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.id
    from public.schedule_reporters r
    join public.schedules sc on sc.id = r.schedule_id and sc.status = 'published' and sc.moderated_at is null
    join public.profiles p on p.threads_handle = r.handle
    where r.schedule_id = p_schedule
    limit 1;
$$;
revoke all on function public.schedule_reporter_member(bigint) from public;
grant execute on function public.schedule_reporter_member(bigint) to anon, authenticated;

drop index public.schedules_reporter_handle_idx;
alter table public.schedules drop column reporter_handle;
