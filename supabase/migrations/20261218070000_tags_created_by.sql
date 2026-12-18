-- 회원이 찾는 작품이 없을 때 승인 없이 바로 작품 태그를 더한다(운영자는 관리 > 태그에서 나중에 다듬는다).
-- 누가 더했는지 남겨 관리 화면에 표시한다. 회원은 tags에 직접 쓰지 못하고, 서버(관리 키)가 확인한 뒤 넣는다.
alter table public.tags add column created_by uuid references auth.users (id) on delete set null;
comment on column public.tags.created_by is '회원이 일정·자랑을 올리며 바로 더한 작품이면 그 회원(운영자가 만든 태그는 null). 관리 > 태그에서 표시한다';
create index tags_created_by_idx on public.tags (created_by) where created_by is not null;
