-- 회원(1단계): 카카오(·스레드) 로그인, 활동명, 저장 동기화, 좋아요, 회원 일정, 신고.
-- 운영자(app_metadata.role = 'admin')는 지금처럼 is_admin()으로 구분한다. 회원은 profiles에 한 줄이 있는 사람이다.

-- 회원 정보: 사이트에 보이는 것은 활동명뿐이다(카카오 닉네임·스레드 아이디는 저장하지 않는다)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null unique check (char_length(nickname) between 2 and 20 and nickname ~ '^[0-9A-Za-z가-힣._-]+$'),
  age_confirmed_at timestamptz not null default now(),
  terms_agreed_at timestamptz not null default now(),
  banned_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.profiles is '회원. 활동명만 공개. 만 14세 이상 확인·약관 동의 시각을 남긴다';
create trigger profiles_set_updated_at before update on public.profiles for each row execute function private.set_updated_at();

-- 지금 요청한 사람이 활동 중인 회원인가(정지되지 않음)
create or replace function private.is_active_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.banned_at is null);
$$;
revoke execute on function private.is_active_member() from public;
grant execute on function private.is_active_member() to authenticated;
grant usage on schema private to authenticated;

-- 정지(banned_at)는 운영자만 바꾼다
create or replace function private.guard_profile_ban()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.banned_at is distinct from old.banned_at and not (select public.is_admin()) then
    raise exception '정지 상태는 운영자만 바꿀 수 있어요';
  end if;
  return new;
end;
$$;
create trigger profiles_guard_ban before update on public.profiles for each row execute function private.guard_profile_ban();

alter table public.profiles enable row level security;
-- 새 표에는 기본 권한이 모두 붙으므로 걷어 내고, 남에게는 활동명만 보이게 칸 단위로 다시 준다
revoke all on public.profiles from anon, authenticated;
grant select (id, nickname, created_at) on public.profiles to anon;
grant select (id, nickname, created_at, banned_at) on public.profiles to authenticated;
grant insert (id, nickname, age_confirmed_at, terms_agreed_at) on public.profiles to authenticated;
grant update (nickname, banned_at) on public.profiles to authenticated;
grant delete on public.profiles to authenticated;
create policy "활동명은 누구나 본다" on public.profiles for select to anon, authenticated using (true);
create policy "자기 회원 정보만 만든다" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "회원은 탈퇴할 수 있다" on public.profiles for delete to authenticated using (id = (select auth.uid()));
create policy "자기 정보만 고친다(운영자는 정지)" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

-- 로그인한 회원의 찜·저장·즐겨찾기(여러 기기에서 같게). 자기 것만 보고 고친다
create table public.member_saves (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('post', 'schedule', 'tag')),
  ref text not null check (char_length(ref) between 1 and 60),
  payload jsonb not null default '{}' check (pg_column_size(payload) < 2000),
  created_at timestamptz not null default now(),
  primary key (user_id, kind, ref)
);
alter table public.member_saves enable row level security;
revoke all on public.member_saves from anon;
revoke all on public.member_saves from authenticated;
grant select, insert, update, delete on public.member_saves to authenticated;
create policy "자기 저장만" on public.member_saves for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 좋아요. 누가 눌렀는지는 본인만 보고, 수는 like_counts()로 누구나 본다
create table public.likes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  target_kind text not null check (target_kind in ('schedule', 'brag')),
  target_id bigint not null,
  created_at timestamptz not null default now(),
  primary key (user_id, target_kind, target_id)
);
create index likes_target_idx on public.likes (target_kind, target_id);
alter table public.likes enable row level security;
revoke all on public.likes from anon;
revoke all on public.likes from authenticated;
grant select, insert, delete on public.likes to authenticated;
create policy "자기 좋아요만 본다" on public.likes for select to authenticated using (user_id = (select auth.uid()));
create policy "회원만 좋아요를 누른다" on public.likes for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_active_member()));
create policy "자기 좋아요만 푼다" on public.likes for delete to authenticated using (user_id = (select auth.uid()));

create or replace function public.like_counts(p_kind text, p_ids bigint[])
returns table (target_id bigint, likes bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select l.target_id, count(*)::bigint from public.likes l
  where l.target_kind = p_kind and l.target_id = any (p_ids[1:200])
  group by l.target_id;
$$;
comment on function public.like_counts(text, bigint[]) is '좋아요 수(누가 눌렀는지는 알려 주지 않는다). 한 번에 200개까지';
revoke execute on function public.like_counts(text, bigint[]) from public;
grant execute on function public.like_counts(text, bigint[]) to anon, authenticated;

-- 회원이 올린 일정: 장소는 고르거나 글로 적는다. 신고로 가려지면 moderated_at이 찍힌다
-- (author_id는 운영자 일정도 있어서 지금처럼 auth.users를 가리킨다. 활동명은 profiles에서 따로 읽는다)
alter table public.schedules
  add column if not exists place_text text check (place_text is null or char_length(place_text) <= 100),
  add column if not exists moderated_at timestamptz;
comment on column public.schedules.place_text is '회원이 글로 적은 장소(등록된 장소가 없을 때)';
comment on column public.schedules.moderated_at is '신고·운영자가 가린 시각. 회원은 다시 공개할 수 없다';

create or replace function private.guard_member_schedule()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- 운영자, 서버 작업(로그인 사용자 없음), 신고 3건으로 가리는 트리거(hide_after_reports)가 바꾸는 것은 그대로 둔다
  if (select auth.uid()) is null or (select public.is_admin()) or pg_trigger_depth() > 1 then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if (select count(*) from public.schedules s
        where s.author_id = new.author_id and s.created_at > now() - interval '1 day') >= 10 then
      raise exception '일정은 하루에 10개까지 올릴 수 있어요';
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
create trigger schedules_guard_member before insert or update on public.schedules
  for each row execute function private.guard_member_schedule();

create policy "회원이 일정을 올린다" on public.schedules for insert to authenticated
  with check (author_id = (select auth.uid()) and (select private.is_active_member()));
create policy "회원은 자기 일정을 고친다" on public.schedules for update to authenticated
  using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()) and (select private.is_active_member()));
create policy "회원은 자기 일정을 지운다" on public.schedules for delete to authenticated using (author_id = (select auth.uid()));
create policy "회원은 자기 일정을 본다" on public.schedules for select to authenticated using (author_id = (select auth.uid()));

create policy "회원은 자기 일정에 태그를 단다" on public.schedule_tags for insert to authenticated
  with check (exists (select 1 from public.schedules s where s.id = schedule_id and s.author_id = (select auth.uid())));
create policy "회원은 자기 일정 태그를 뗀다" on public.schedule_tags for delete to authenticated
  using (exists (select 1 from public.schedules s where s.id = schedule_id and s.author_id = (select auth.uid())));

-- 신고: 서로 다른 회원 3명이 신고하면 바로 가리고 운영자가 확인한다
create table public.reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  target_kind text not null check (target_kind in ('schedule', 'brag')),
  target_id bigint not null,
  reason text not null check (reason in ('trade', 'copyright', 'privacy', 'abuse', 'spam', 'rights', 'wrong')),
  detail text not null default '' check (char_length(detail) <= 300),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (reporter_id, target_kind, target_id)
);
comment on table public.reports is '신고. reason: trade(거래)·copyright(남의 사진)·privacy(개인정보)·abuse(욕설·비방)·spam(광고)·rights(권리 침해)·wrong(틀린 정보)';
create index reports_target_idx on public.reports (target_kind, target_id);
alter table public.reports enable row level security;
revoke all on public.reports from anon;
revoke all on public.reports from authenticated;
grant select, insert, update on public.reports to authenticated;
create policy "회원이 신고한다" on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()) and (select private.is_active_member()));
create policy "운영자는 신고를 보고 처리한다" on public.reports for select to authenticated using ((select public.is_admin()) or reporter_id = (select auth.uid()));
create policy "운영자만 신고를 처리한다" on public.reports for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create or replace function private.hide_after_reports()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.reports r where r.reporter_id = new.reporter_id and r.created_at > now() - interval '1 day') > 20 then
    raise exception '신고는 하루에 20번까지 할 수 있어요';
  end if;
  if (select count(distinct r.reporter_id) from public.reports r
      where r.target_kind = new.target_kind and r.target_id = new.target_id and r.resolved_at is null) >= 3 then
    if new.target_kind = 'schedule' then
      update public.schedules set status = 'hidden', moderated_at = now() where id = new.target_id and status = 'published';
    end if;
  end if;
  return new;
end;
$$;
create trigger reports_hide_after after insert on public.reports for each row execute function private.hide_after_reports();
