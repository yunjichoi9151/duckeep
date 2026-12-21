-- 날짜 미정(월·연도만, 또는 아직 모름)을 판매뿐 아니라 행사·애니·기타에서도 쓸 수 있게: 종류 제한을 없앤다.
alter table public.schedules drop constraint schedules_month_only_shape;
alter table public.schedules add constraint schedules_month_only_shape check (
  not month_only
  or (
    starts_at is null and extract(day from starts_on) = 1
    and (
      ends_on is null
      or (extract(month from starts_on) = 1 and ends_on = make_date(extract(year from starts_on)::int, 12, 31))
    )
  )
);
