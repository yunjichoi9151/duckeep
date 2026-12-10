-- Duckeep 회원 기능 초기 스키마
-- 공개 프로필, 동의 기록(본인만), 관심 장르, 스레드 연동 정보(배지·팔로워 수)

-- 서버 전용 함수를 두는 비공개 스키마 (Data API에 노출되지 않음)
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- updated_at 자동 갱신
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. 프로필 (다른 사용자도 볼 수 있는 정보만)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 20),
  avatar_url text,
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.profiles is '공개 프로필. 동의 기록·연락처 같은 개인 정보는 두지 않는다.';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

alter table public.profiles enable row level security;
grant select on public.profiles to anon, authenticated;
grant update (nickname, avatar_url, onboarded_at) on public.profiles to authenticated;

create policy "누구나 프로필을 볼 수 있다" on public.profiles
  for select to anon, authenticated
  using (true);

create policy "본인 프로필만 수정한다" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 2. 약관·개인정보·연령·마케팅 동의 (본인만 볼 수 있음)
create table public.user_consents (
  user_id uuid primary key references auth.users (id) on delete cascade,
  terms_agreed_at timestamptz not null,
  privacy_agreed_at timestamptz not null,
  age14_confirmed_at timestamptz not null,
  marketing_opt_in boolean not null default false,
  marketing_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.user_consents is '가입 동의 기록. 필수 3개는 동의 시각, 마케팅은 선택. 본인만 접근.';

create trigger user_consents_set_updated_at
  before update on public.user_consents
  for each row execute function private.set_updated_at();

alter table public.user_consents enable row level security;
grant select, insert on public.user_consents to authenticated;
grant update (marketing_opt_in, marketing_updated_at) on public.user_consents to authenticated;

create policy "본인 동의 기록을 본다" on public.user_consents
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "본인 동의 기록을 남긴다" on public.user_consents
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "본인 마케팅 동의를 바꾼다" on public.user_consents
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 3. 장르 목록 (운영자가 관리, 누구나 읽기)
create table public.genres (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.genres enable row level security;
grant select on public.genres to anon, authenticated;

create policy "누구나 장르 목록을 본다" on public.genres
  for select to anon, authenticated
  using (is_active);

insert into public.genres (slug, name, sort_order) values
  ('chiikawa', '치이카와', 10),
  ('haikyu', '하이큐', 20),
  ('my-hero-academia', '나의 히어로 아카데미아', 30),
  ('jujutsu-kaisen', '주술회전', 40),
  ('demon-slayer', '귀멸의 칼날', 50),
  ('blue-lock', '블루록', 60),
  ('spy-family', '스파이 패밀리', 70),
  ('sanrio', '산리오', 80);

-- 4. 사용자별 관심 장르
create table public.user_genres (
  user_id uuid not null references auth.users (id) on delete cascade,
  genre_id bigint not null references public.genres (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, genre_id)
);
create index user_genres_genre_id_idx on public.user_genres (genre_id);

alter table public.user_genres enable row level security;
grant select, insert, delete on public.user_genres to authenticated;

create policy "본인 관심 장르를 본다" on public.user_genres
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "본인 관심 장르를 추가한다" on public.user_genres
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "본인 관심 장르를 뺀다" on public.user_genres
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 5. 스레드 연동 정보 (배지 표시용, 쓰기는 서버만)
create table public.threads_links (
  user_id uuid primary key references auth.users (id) on delete cascade,
  threads_user_id text not null unique,
  username text not null,
  followers_count int,
  followers_synced_at timestamptz,
  linked_at timestamptz not null default now()
);
comment on table public.threads_links is '스레드 연동 결과. OAuth 검증 후 서버(시크릿 키)만 쓴다. 토큰은 여기에 두지 않는다.';

alter table public.threads_links enable row level security;
grant select on public.threads_links to anon, authenticated;
grant delete on public.threads_links to authenticated;

create policy "누구나 연동 배지를 본다" on public.threads_links
  for select to anon, authenticated
  using (true);

create policy "본인 연동을 해제한다" on public.threads_links
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 6. 가입 시 프로필 자동 생성
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, nickname, avatar_url)
  values (
    new.id,
    left(coalesce(
      nullif(new.raw_user_meta_data ->> 'nickname', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      '덕키퍼' || substr(replace(new.id::text, '-', ''), 1, 6)
    ), 20),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  );
  return new;
end;
$$;
revoke execute on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();
