-- 날짜가 아직 월까지만 정해진 판매 일정("2027년 3월 판매 예정").
-- starts_on은 그달 1일로 두고 month_only로 표시한다. 시각·마감일은 없다. 판매(release)에만 쓴다.
alter table public.schedules
  add column month_only boolean not null default false;

alter table public.schedules
  add constraint schedules_month_only_shape check (
    not month_only
    or (extract(day from starts_on) = 1 and ends_on is null and starts_at is null and kind in ('release', 'preorder'))
  );
