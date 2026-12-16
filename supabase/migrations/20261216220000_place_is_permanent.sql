-- 장소 = 어디, 일정 = 언제. 상설 매장만 늘 지도에 보이고, 아닌 곳은 연결된 일정이 진행 중이거나 곧 시작할 때만 보인다
alter table public.places add column is_permanent boolean not null default false;
comment on column public.places.is_permanent is '상설 매장(늘 열려 있는 곳). 아니면 연결된 일정이 진행 중이거나 곧 시작할 때만 지도에 보인다';
update public.places set is_permanent = true where kind in ('shop', 'cafe') and starts_on is null and ends_on is null;
