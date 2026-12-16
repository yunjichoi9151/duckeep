-- 굿즈 자랑에 굿즈 이름 두 개: 한국어(번개장터 검색), 일본어(메루카리를 메루카링으로 검색).
-- 자랑글 화면에 "번개장터에서 찾기", "메루카링에서 찾기" 버튼을 만든다. 판매글이 아니라 검색 결과로 보낸다(판매글은 금방 사라져서).
alter table public.brags
  add column name_ko text check (name_ko is null or char_length(name_ko) between 1 and 60),
  add column name_ja text check (name_ja is null or char_length(name_ja) between 1 and 80);
comment on column public.brags.name_ko is '굿즈 이름(한국어). 번개장터 검색에 쓴다';
comment on column public.brags.name_ja is '굿즈 이름(일본어). 메루카리(메루카링) 검색에 쓴다';
