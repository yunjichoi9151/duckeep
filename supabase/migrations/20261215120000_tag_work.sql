-- 최애 태그 정리: 인물이 속한 작품을 잇고, 새 태그는 '기타'로 시작한다.
-- 지금까지는 기본값이 'character'라 모든 태그가 "인물"로 들어갔다. 종류는 관리 화면(태그)에서 고른다.
alter table public.tags alter column kind set default 'other';

alter table public.tags
  add column if not exists work_id bigint references public.tags (id) on delete set null;
alter table public.tags
  add constraint tags_work_not_self check (work_id is null or work_id <> id);
create index if not exists tags_work_id_idx on public.tags (work_id);

comment on column public.tags.kind is '작품(work)·인물(character)·브랜드(brand)·기타(other). 작품·인물·브랜드는 게시물이 없어도 남긴다';
comment on column public.tags.work_id is '인물이 속한 작품(예: 우사기 → 치이카와). 작품 페이지에 소속 인물의 게시물도 모은다';
