-- 1) 예약 공개: status='published'이고 published_at이 미래면 "예약". 그 시각이 되면 RLS가 자동으로 보여 준다.
-- 2) 아이템 가격 통화(엔화 등), 링크 점검 결과
-- 3) 게시물 카드뉴스 여러 장, 목록용 작은 대표 사진

-- 공개 조건을 한곳에서: 공개 상태이고 공개 시각이 지났다
create or replace function public.is_live_post(p_status public.post_status, p_published_at timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_status = 'published' and p_published_at is not null and p_published_at <= now();
$$;
comment on function public.is_live_post(public.post_status, timestamptz) is '방문자에게 보이는 게시물인가(예약 시각 전이면 아직 아님)';

drop policy "공개 게시물만 보인다" on public.posts;
create policy "공개 게시물만 보인다" on public.posts for select to anon, authenticated
  using (public.is_live_post(status, published_at) or (select public.is_admin()));

drop policy "공개 게시물의 아이템만 보인다" on public.items;
create policy "공개 게시물의 아이템만 보인다" on public.items for select to anon, authenticated
  using ((select public.is_admin()) or exists (
    select 1 from public.posts p where p.id = items.post_id and public.is_live_post(p.status, p.published_at)));

drop policy "공개 게시물에 쓰인 장소만 보인다" on public.places;
create policy "공개 게시물에 쓰인 장소만 보인다" on public.places for select to anon, authenticated
  using ((select public.is_admin()) or exists (
    select 1 from public.items i join public.posts p on p.id = i.post_id
    where i.place_id = places.id and public.is_live_post(p.status, p.published_at)));

drop policy "공개 게시물의 태그 연결만 보인다" on public.post_tags;
create policy "공개 게시물의 태그 연결만 보인다" on public.post_tags for select to anon, authenticated
  using ((select public.is_admin()) or exists (
    select 1 from public.posts p where p.id = post_tags.post_id and public.is_live_post(p.status, p.published_at)));

-- 다음 예약 공개 시각. 방문자 화면 캐시가 그 시각에 맞춰 새로 고쳐지게 쓴다(시각만 알려 주고 내용은 안 보인다)
create or replace function public.next_publish_at()
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select min(published_at) from public.posts where status = 'published' and published_at > now();
$$;
comment on function public.next_publish_at() is '가장 가까운 예약 공개 시각(없으면 null). 캐시 시간 계산용';
revoke execute on function public.next_publish_at() from public;
grant execute on function public.next_publish_at() to anon, authenticated;

-- 아이템: 통화, 링크 점검 결과
alter table public.items
  add column currency text not null default 'KRW' check (currency in ('KRW', 'JPY', 'USD', 'CNY', 'TWD')),
  add column link_status text check (link_status in ('ok', 'broken', 'unknown')),
  add column link_checked_at timestamptz;
comment on column public.items.currency is '가격 통화. KRW(원)·JPY(엔) 등';
comment on column public.items.link_status is '마지막 링크 점검 결과';

-- 게시물: 카드뉴스 여러 장, 목록용 작은 대표 사진
alter table public.posts
  add column card_paths text[] not null default '{}' check (cardinality(card_paths) <= 20),
  add column cover_thumb_path text;
comment on column public.posts.card_paths is '카드뉴스 이미지들(순서대로). 게시물 화면에서 넘겨 본다';
comment on column public.posts.cover_thumb_path is '목록에 쓰는 작은 대표 사진(없으면 대표 사진)';
