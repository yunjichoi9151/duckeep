-- 회원이 장소 목록에 없는 곳을 올릴 때 지도 링크를 함께 받는다. 운영자는 이걸 보고 장소를 만들어 연결한다
alter table public.schedules
  add column place_url text
  constraint schedules_place_url_check check (place_url is null or (place_url ~ '^https://' and char_length(place_url) <= 500));
comment on column public.schedules.place_url is '회원이 장소 목록에 없는 곳을 알려 줄 때 붙인 지도 링크(네이버·구글). 운영자가 장소로 등록하면 비운다';
