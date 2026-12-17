-- 회원이 일정을 올리며 네이버지도 링크로 장소를 새로 더할 수 있다.
-- 서버가 링크에서 이름·주소·좌표를 읽어 비밀 키로 넣는다(회원이 places에 직접 쓰지는 않는다). 누가 더했는지 남긴다.
alter table public.places
  add column created_by uuid references auth.users (id) on delete set null;
comment on column public.places.created_by is '회원이 일정을 올리며 더한 장소면 그 회원(운영자가 만든 장소는 null)';
create index places_created_by_idx on public.places (created_by) where created_by is not null;
