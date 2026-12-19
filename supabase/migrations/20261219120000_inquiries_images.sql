-- 오류 문의에 붙인 사진(스크린샷). 로그인한 회원만, 자기 폴더(members/회원 id/) 사진 3장까지(서버가 한 번 더 확인)
alter table public.inquiries add column if not exists image_paths text[] not null default '{}'
  check (cardinality(image_paths) <= 3);
comment on column public.inquiries.image_paths is '오류 문의 스크린샷(media 버킷 members/회원 id/ 아래). 3장까지';
