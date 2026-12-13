-- 통계 보강: 방문(탭마다 한 번)과 장소 길찾기 클릭을 센다.
-- visit: 사이트에 처음 들어온 순간 한 번. page에 처음 본 화면 종류(home·map·post 등)를 남긴다.
-- route: 지도 페이지에서 "네이버지도/구글맵으로 길찾기"를 누름. place_id에 장소를 남긴다.
-- 여전히 사람을 알아볼 수 있는 값은 남기지 않는다.
alter type public.event_kind add value if not exists 'visit';
alter type public.event_kind add value if not exists 'route';

alter table public.events
  add column if not exists page text check (page is null or page in ('home', 'map', 'post', 'series', 'search', 'saved', 'tag', 'other')),
  add column if not exists place_id bigint references public.places (id) on delete set null;

create index if not exists events_place_id_idx on public.events (place_id);
