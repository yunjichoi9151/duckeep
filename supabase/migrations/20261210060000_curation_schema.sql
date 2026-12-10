-- Duckeep v2: 덕질 큐레이션 링크
-- 회원 기능을 지우고, 운영자 한 명이 올리는 게시물·아이템·장소 구조로 바꾼다.
-- 방문자는 공개된 것만 읽고, 쓰기는 운영자(app_metadata.role = 'admin')만 한다.

------------------------------------------------------------
-- 1. 회원 기능 지우기
------------------------------------------------------------
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists private.handle_new_user();
drop table if exists public.threads_links;
drop table if exists public.user_genres;
drop table if exists public.genres;
drop table if exists public.user_consents;
drop table if exists public.profiles;

------------------------------------------------------------
-- 2. 운영자 판별
-- app_metadata는 사용자가 스스로 바꿀 수 없다. 운영자 표시는 SQL이나 대시보드로만 붙인다.
------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin', false);
$$;
comment on function public.is_admin() is '지금 요청이 운영자 계정인지. RLS 정책에서 쓴다.';
revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

------------------------------------------------------------
-- 3. 값 목록
------------------------------------------------------------
create type public.post_status as enum ('draft', 'published', 'hidden');
create type public.item_kind as enum ('product', 'place', 'link', 'info');
create type public.item_status as enum ('active', 'sold_out', 'ended');
create type public.disclosure as enum ('none', 'affiliate', 'sponsored');
create type public.tag_kind as enum ('character', 'work', 'brand', 'other');
create type public.place_kind as enum ('popup', 'cafe', 'shop', 'exhibition', 'other');
create type public.event_kind as enum ('view', 'click', 'search');
create type public.event_source as enum ('threads', 'instagram', 'direct', 'other');

------------------------------------------------------------
-- 4. 테이블
------------------------------------------------------------

-- 사이트 정보: 한 줄만 둔다
create table public.site_profile (
  id smallint primary key default 1 check (id = 1),
  name text not null default 'Duckeep',
  bio text not null default '',
  avatar_path text,
  links jsonb not null default '[]'::jsonb check (jsonb_typeof(links) = 'array'),
  affiliate_notice text not null default '',
  updated_at timestamptz not null default now()
);
comment on column public.site_profile.links is 'SNS 링크 [{label, url}]';
comment on column public.site_profile.affiliate_notice is '제휴·협찬 아이템이 있는 게시물 맨 위에 보이는 안내 문구';

create table public.series (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z][a-z0-9-]{0,19}$'),
  name text not null check (char_length(name) between 1 and 30),
  number_format text check (number_format is null or position('{n}' in number_format) > 0),
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
comment on column public.series.slug is '주소 줄임말. duckeep.com/<slug>/<번호>';
comment on column public.series.number_format is '번호 표기. {n} 자리에 세 자리 번호. null이면 번호 없는 시리즈(한 장 정보)';

create table public.posts (
  id bigint generated always as identity primary key,
  series_id bigint not null references public.series (id),
  number int check (number is null or number > 0),
  slug text check (slug is null or slug ~ '^[a-z0-9][a-z0-9-]{0,59}$'),
  title text not null check (char_length(title) between 1 and 80),
  summary text not null default '',
  cover_path text,
  source_url text,
  status public.post_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (series_id, number),
  unique (series_id, slug),
  check (number is not null or slug is not null),
  check (status <> 'published' or published_at is not null)
);
create index posts_series_id_idx on public.posts (series_id);
create index posts_published_idx on public.posts (published_at desc) where status = 'published';

create table public.tags (
  id bigint generated always as identity primary key,
  name text not null unique check (char_length(name) between 1 and 30),
  aliases text[] not null default '{}',
  kind public.tag_kind not null default 'character',
  created_at timestamptz not null default now()
);
comment on column public.tags.aliases is '다른 표기. 예: 우사기 → {토끼, うさぎ}. 검색에 함께 쓴다';

create table public.post_tags (
  post_id bigint not null references public.posts (id) on delete cascade,
  tag_id bigint not null references public.tags (id) on delete cascade,
  primary key (post_id, tag_id)
);
create index post_tags_tag_id_idx on public.post_tags (tag_id);

create table public.map_lists (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 30),
  google_url text,
  naver_url text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
comment on table public.map_lists is '지역·주제별 저장 목록. 구글맵·네이버지도 앱에서 만든 목록의 공유 링크';

create table public.places (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 60),
  address text not null default '',
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  country text not null default 'KR' check (country ~ '^[A-Z]{2}$'),
  naver_url text,
  google_url text,
  starts_on date,
  ends_on date,
  kind public.place_kind not null default 'other',
  map_list_id bigint references public.map_lists (id) on delete set null,
  saved_to_list boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on >= starts_on),
  check ((lat is null) = (lng is null))
);
create index places_map_list_id_idx on public.places (map_list_id);
comment on column public.places.saved_to_list is '운영자가 구글맵·네이버지도 저장 목록에도 넣었는지';

create table public.items (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts (id) on delete cascade,
  kind public.item_kind not null,
  sort_order int not null default 0,
  title text not null check (char_length(title) between 1 and 80),
  image_path text,
  url text,
  note text not null default '',
  disclosure public.disclosure not null default 'none',
  status public.item_status not null default 'active',
  -- 상품
  price int check (price is null or price >= 0),
  price_checked_on date,
  seller text,
  -- 장소
  place_id bigint references public.places (id) on delete restrict,
  -- 정보
  body text not null default '',
  copy_texts text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind <> 'place' or place_id is not null),
  check (kind = 'place' or place_id is null),
  check (url is null or url ~ '^https?://')
);
create index items_post_id_idx on public.items (post_id, sort_order);
create index items_place_id_idx on public.items (place_id);

create table public.events (
  id bigint generated always as identity primary key,
  kind public.event_kind not null,
  post_id bigint references public.posts (id) on delete set null,
  item_id bigint references public.items (id) on delete set null,
  query text check (query is null or char_length(query) <= 100),
  result_count int,
  source public.event_source not null default 'other',
  created_at timestamptz not null default now()
);
comment on table public.events is '방문·클릭·검색 기록. 사람을 알아볼 수 있는 값(IP·기기·쿠키)은 남기지 않는다. 서버(시크릿 키)만 쓴다';
create index events_created_at_idx on public.events (created_at);
create index events_post_id_idx on public.events (post_id);
create index events_item_id_idx on public.events (item_id);

-- updated_at 자동 갱신 (private.set_updated_at은 첫 마이그레이션에서 만듦)
create trigger site_profile_set_updated_at before update on public.site_profile for each row execute function private.set_updated_at();
create trigger posts_set_updated_at before update on public.posts for each row execute function private.set_updated_at();
create trigger places_set_updated_at before update on public.places for each row execute function private.set_updated_at();
create trigger items_set_updated_at before update on public.items for each row execute function private.set_updated_at();

------------------------------------------------------------
-- 5. 권한과 RLS
-- 기본 권한은 꺼 두었으므로(tighten_member_grants) 필요한 것만 준다.
------------------------------------------------------------
alter table public.site_profile enable row level security;
alter table public.series enable row level security;
alter table public.posts enable row level security;
alter table public.tags enable row level security;
alter table public.post_tags enable row level security;
alter table public.map_lists enable row level security;
alter table public.places enable row level security;
alter table public.items enable row level security;
alter table public.events enable row level security;

grant select on public.site_profile, public.series, public.posts, public.tags, public.post_tags,
  public.map_lists, public.places, public.items to anon, authenticated;
grant insert, update, delete on public.site_profile, public.series, public.posts, public.tags, public.post_tags,
  public.map_lists, public.places, public.items to authenticated;
grant select on public.events to authenticated;

-- 읽기
create policy "누구나 사이트 정보를 본다" on public.site_profile for select to anon, authenticated using (true);
create policy "누구나 쓰는 중인 시리즈를 본다" on public.series for select to anon, authenticated
  using (is_active or (select public.is_admin()));
create policy "공개 게시물만 보인다" on public.posts for select to anon, authenticated
  using (status = 'published' or (select public.is_admin()));
create policy "누구나 태그를 본다" on public.tags for select to anon, authenticated using (true);
create policy "공개 게시물의 태그 연결만 보인다" on public.post_tags for select to anon, authenticated
  using ((select public.is_admin()) or exists (
    select 1 from public.posts p where p.id = post_id and p.status = 'published'));
create policy "누구나 저장 목록을 본다" on public.map_lists for select to anon, authenticated using (true);
create policy "공개 게시물에 쓰인 장소만 보인다" on public.places for select to anon, authenticated
  using ((select public.is_admin()) or exists (
    select 1 from public.items i join public.posts p on p.id = i.post_id
    where i.place_id = places.id and p.status = 'published'));
create policy "공개 게시물의 아이템만 보인다" on public.items for select to anon, authenticated
  using ((select public.is_admin()) or exists (
    select 1 from public.posts p where p.id = post_id and p.status = 'published'));
create policy "운영자만 기록을 본다" on public.events for select to authenticated using ((select public.is_admin()));

-- 쓰기: 운영자만
create policy "운영자만 사이트 정보를 고친다" on public.site_profile for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "운영자만 시리즈를 추가한다" on public.series for insert to authenticated with check ((select public.is_admin()));
create policy "운영자만 시리즈를 고친다" on public.series for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "운영자만 시리즈를 지운다" on public.series for delete to authenticated using ((select public.is_admin()));

create policy "운영자만 게시물을 추가한다" on public.posts for insert to authenticated with check ((select public.is_admin()));
create policy "운영자만 게시물을 고친다" on public.posts for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "운영자만 게시물을 지운다" on public.posts for delete to authenticated using ((select public.is_admin()));

create policy "운영자만 태그를 추가한다" on public.tags for insert to authenticated with check ((select public.is_admin()));
create policy "운영자만 태그를 고친다" on public.tags for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "운영자만 태그를 지운다" on public.tags for delete to authenticated using ((select public.is_admin()));

create policy "운영자만 태그를 단다" on public.post_tags for insert to authenticated with check ((select public.is_admin()));
create policy "운영자만 태그 연결을 고친다" on public.post_tags for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "운영자만 태그를 뗀다" on public.post_tags for delete to authenticated using ((select public.is_admin()));

create policy "운영자만 저장 목록을 추가한다" on public.map_lists for insert to authenticated with check ((select public.is_admin()));
create policy "운영자만 저장 목록을 고친다" on public.map_lists for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "운영자만 저장 목록을 지운다" on public.map_lists for delete to authenticated using ((select public.is_admin()));

create policy "운영자만 장소를 추가한다" on public.places for insert to authenticated with check ((select public.is_admin()));
create policy "운영자만 장소를 고친다" on public.places for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "운영자만 장소를 지운다" on public.places for delete to authenticated using ((select public.is_admin()));

create policy "운영자만 아이템을 추가한다" on public.items for insert to authenticated with check ((select public.is_admin()));
create policy "운영자만 아이템을 고친다" on public.items for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "운영자만 아이템을 지운다" on public.items for delete to authenticated using ((select public.is_admin()));

------------------------------------------------------------
-- 6. 사진 저장소 (공개 읽기, 운영자만 올리기)
------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

create policy "운영자만 사진을 본다(목록)" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));
create policy "운영자만 사진을 올린다" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select public.is_admin()));
create policy "운영자만 사진을 바꾼다" on storage.objects for update to authenticated
  using (bucket_id = 'media' and (select public.is_admin())) with check (bucket_id = 'media' and (select public.is_admin()));
create policy "운영자만 사진을 지운다" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));

------------------------------------------------------------
-- 7. 처음 값
------------------------------------------------------------
insert into public.site_profile (id, name, bio, links, affiliate_notice) values (
  1,
  'Duckeep',
  '덕질템·굿즈·장소 추천 링크를 모아 두는 곳',
  '[]',
  '이 게시물에는 제휴 링크가 있어요. 링크로 구매하면 운영자가 일정액의 수수료를 받아요.'
);

insert into public.series (slug, name, number_format, sort_order) values
  ('pick', '덕질템', '덕질템 #{n}', 10),
  ('goods', '굿즈 소개', '굿즈 #{n}', 20),
  ('info', '정보 소개', '정보 #{n}', 30),
  ('place', '장소 추천', '장소 #{n}', 40),
  ('note', '한 장 정보', null, 50);
