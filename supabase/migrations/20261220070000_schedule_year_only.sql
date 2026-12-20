-- 연도만 정해진 판매 일정("2027년 판매 예정"): month_only이면서 그해 1월 1일 ~ 12월 31일로 저장한다.
alter table public.schedules drop constraint schedules_month_only_shape;
alter table public.schedules add constraint schedules_month_only_shape check (
  not month_only
  or (
    starts_at is null and kind in ('release', 'preorder') and extract(day from starts_on) = 1
    and (
      ends_on is null
      or (extract(month from starts_on) = 1 and ends_on = make_date(extract(year from starts_on)::int, 12, 31))
    )
  )
);
