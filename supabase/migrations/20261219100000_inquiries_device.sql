-- 오류 문의일 때만 기기·브라우저 종류와 화면 크기를 함께 남긴다(재현하려고). 문의와 함께 1년 뒤 지워진다
alter table public.inquiries add column if not exists device text check (device is null or char_length(device) <= 300);
comment on column public.inquiries.device is '오류 문의일 때 기기·브라우저·화면 크기(예: iPhone · Safari · 390×844)';
