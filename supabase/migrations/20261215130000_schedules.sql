-- 일정: 생일카페·팝업·콜라보카페·전시·발매·예약 판매·공연. 운영자가 올리고(1단계부터 회원도), 최애 태그로 묶는다.
-- 장소는 위치만 맡고, 기간은 일정이 맡는다(같은 장소에서 일정이 여러 번 열릴 수 있다).
create type public.schedule_kind as enum ('birthday_cafe', 'popup', 'collab_cafe', 'exhibition', 'release', 'preorder', 'concert', 'other');

create table public.schedules (
  id bigint generated always as identity primary key,
  kind public.schedule_kind not null,
  title text not null check (char_length(title) between 1 and 100),
  starts_on date not null,
  ends_on date check (ends_on is null or ends_on >= starts_on),
  starts_at time,
  place_id bigint references public.places (id) on delete set null,
  post_id bigint references public.posts (id) on delete set null,
  source_url text check (source_url is null or source_url ~ '^https?://'),
  buy_url text check (buy_url is null or buy_url ~ '^https?://'),
  note text not null default '' check (char_length(note) <= 300),
  status public.post_status not null default 'published',
  published_at timestamptz default now(),
  author_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or published_at is not null)
);
comment on table public.schedules is '덕질 일정. 하루짜리는 ends_on을 비운다. author_id가 있으면 회원이 올린 일정';
comment on column public.schedules.starts_at is '시작 시각(현지 시각). 발매·예매 오픈처럼 시각이 중요할 때만';
comment on column public.schedules.buy_url is '구매처(예약 판매·발매). 제휴 링크일 수 있다';
create index schedules_starts_on_idx on public.schedules (starts_on);
create index schedules_ends_on_idx on public.schedules (ends_on);
create index schedules_place_id_idx on public.schedules (place_id);
create index schedules_post_id_idx on public.schedules (post_id);
create index schedules_author_id_idx on public.schedules (author_id);
create trigger schedules_set_updated_at before update on public.schedules for each row execute function private.set_updated_at();

create table public.schedule_tags (
  schedule_id bigint not null references public.schedules (id) on delete cascade,
  tag_id bigint not null references public.tags (id) on delete cascade,
  primary key (schedule_id, tag_id)
);
create index schedule_tags_tag_id_idx on public.schedule_tags (tag_id);

alter table public.schedules enable row level security;
alter table public.schedule_tags enable row level security;
grant select on public.schedules, public.schedule_tags to anon, authenticated;
grant insert, update, delete on public.schedules, public.schedule_tags to authenticated;

create policy "공개 일정만 보인다" on public.schedules for select to anon, authenticated
  using ((select public.is_admin()) or public.is_live_post(status, published_at));
create policy "운영자만 일정을 추가한다" on public.schedules for insert to authenticated with check ((select public.is_admin()));
create policy "운영자만 일정을 고친다" on public.schedules for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "운영자만 일정을 지운다" on public.schedules for delete to authenticated using ((select public.is_admin()));

create policy "공개 일정의 태그 연결만 보인다" on public.schedule_tags for select to anon, authenticated
  using ((select public.is_admin()) or exists (
    select 1 from public.schedules s where s.id = schedule_tags.schedule_id and public.is_live_post(s.status, s.published_at)));
create policy "운영자만 일정에 태그를 단다" on public.schedule_tags for insert to authenticated with check ((select public.is_admin()));
create policy "운영자만 일정 태그를 뗀다" on public.schedule_tags for delete to authenticated using ((select public.is_admin()));

-- 장소: 공개 게시물뿐 아니라 공개 일정에 쓰인 장소도 보인다
drop policy "공개 게시물에 쓰인 장소만 보인다" on public.places;
create policy "공개 게시물·일정에 쓰인 장소만 보인다" on public.places for select to anon, authenticated
  using ((select public.is_admin())
    or exists (select 1 from public.items i join public.posts p on p.id = i.post_id
               where i.place_id = places.id and public.is_live_post(p.status, p.published_at))
    or exists (select 1 from public.schedules s where s.place_id = places.id and public.is_live_post(s.status, s.published_at)));

-- 다음 예약 공개 시각에 일정도 넣는다
create or replace function public.next_publish_at()
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select min(t) from (
    select min(published_at) as t from public.posts where status = 'published' and published_at > now()
    union all
    select min(published_at) from public.schedules where status = 'published' and published_at > now()
  ) x;
$$;

-- 기록: 일정 저장·최애 즐겨찾기·캘린더에 추가
alter type public.event_kind add value if not exists 'save';
alter type public.event_kind add value if not exists 'favorite';
alter type public.event_kind add value if not exists 'calendar';
alter table public.events
  add column if not exists schedule_id bigint references public.schedules (id) on delete set null,
  add column if not exists tag_id bigint references public.tags (id) on delete set null;
create index if not exists events_schedule_id_idx on public.events (schedule_id);
create index if not exists events_tag_id_idx on public.events (tag_id);

-- 기간이 있던 장소는 일정으로 옮긴다(장소의 기간 칸은 더 쓰지 않는다)
with moved as (
  insert into public.schedules (kind, title, starts_on, ends_on, place_id, post_id)
  select
    case pl.kind when 'popup' then 'popup' when 'cafe' then 'collab_cafe' when 'exhibition' then 'exhibition' else 'other' end::public.schedule_kind,
    left(pl.name, 100),
    coalesce(pl.starts_on, pl.ends_on),
    case when pl.starts_on is null then null else pl.ends_on end,
    pl.id,
    (select i.post_id from public.items i where i.place_id = pl.id order by i.post_id limit 1)
  from public.places pl
  where pl.starts_on is not null or pl.ends_on is not null
  returning id, post_id
)
insert into public.schedule_tags (schedule_id, tag_id)
select m.id, pt.tag_id
from moved m
join public.post_tags pt on pt.post_id = m.post_id
join public.tags t on t.id = pt.tag_id and t.kind in ('work', 'character')
on conflict do nothing;

comment on column public.places.starts_on is '더 쓰지 않음(일정으로 옮김). 다음 정리 때 지운다';
comment on column public.places.ends_on is '더 쓰지 않음(일정으로 옮김). 다음 정리 때 지운다';
