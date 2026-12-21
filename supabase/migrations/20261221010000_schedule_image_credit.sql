-- 사진 출처: 사진을 찍거나 처음 올린 곳(예: 이치방쿠지 트위터). 일정 화면의 사진 아래에 보인다.
-- 정보를 알려 준 제보자와 사진 주인이 다를 때 사진 주인을 따로 밝히려고 둔다.
alter table public.schedules add column image_credit text check (char_length(image_credit) <= 100);
comment on column public.schedules.image_credit is '사진 출처(사진을 찍거나 처음 올린 곳). 일정 화면의 사진 아래에 보인다';
