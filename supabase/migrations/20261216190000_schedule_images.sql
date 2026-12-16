-- 일정 이미지: 행사 포스터·공식 이미지 여러 장. 첫 장이 대표 이미지(목록 썸네일)
alter table public.schedules
  add column image_paths text[] not null default '{}'::text[]
  constraint schedules_image_paths_max check (cardinality(image_paths) <= 20);
