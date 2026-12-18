-- 운영자 본인의 회원 계정 표시. 관리 화면에서 이 계정이 올린 일정·장소를 "회원"으로 따로 표시하지 않는다.
-- 회원은 이 열을 읽거나 바꿀 수 없다(열 단위 권한을 주지 않음). 서버(관리 키)만 읽는다.
-- 어느 계정인지는 데이터라 여기 적지 않고, 운영자가 SQL로 켠다: update public.profiles set is_operator = true where id = '<회원 id>';
alter table public.profiles add column is_operator boolean not null default false;
comment on column public.profiles.is_operator is '운영자 본인의 회원 계정. 관리 화면에서 회원이 올린 것으로 따로 표시하지 않는다. 회원은 바꿀 수 없다(열 권한 없음)';
