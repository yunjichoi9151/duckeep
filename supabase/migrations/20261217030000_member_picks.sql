-- 회원 추천템: 굿즈 자랑과 같은 표(brags)를 쓰고 kind로 나눈다.
-- 사진·좋아요·신고·가림·지우기를 그대로 같이 쓴다. 추천템은 분류와 물건 이름이 꼭 있고, 가격은 선택.
alter table public.brags
  add column kind text not null default 'brag' check (kind in ('brag', 'pick')),
  add column category text check (category is null or category in ('display', 'storage', 'deco', 'outing')),
  add column price integer check (price is null or price between 0 and 10000000);
alter table public.brags
  add constraint brags_pick_fields check (kind = 'brag' or (category is not null and name_ko is not null));
comment on column public.brags.kind is 'brag: 굿즈 자랑, pick: 덕후들의 추천템';
comment on column public.brags.category is '추천템 분류: display 진열, storage 수납, deco 꾸미기, outing 외출';
comment on column public.brags.price is '추천템 가격(원, 선택)';

drop index if exists public.brags_created_idx;
create index brags_kind_created_idx on public.brags (kind, created_at desc) where status = 'published' and moderated_at is null;

-- 회원이 쓸 수 있는 칸. 종류(kind)는 올릴 때만 정하고 바꿀 수 없다.
-- 굿즈 이름 칸은 앞 마이그레이션에서 권한이 빠져 있어 여기서 함께 연다.
grant insert (kind, category, price, name_ko, name_ja) on public.brags to authenticated;
grant update (category, price, name_ko, name_ja) on public.brags to authenticated;
