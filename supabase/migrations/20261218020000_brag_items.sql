-- 굿즈 자랑 사진 속 굿즈를 낱개로(최대 5개). 굿즈마다 한국어 이름과 메루카리 검색 단어 목록을 둔다.
-- 찾아보기 창에서 단어를 빼며 넓혀 찾는다(정확한 검색어 하나를 맞히기 어려워서).
alter table public.brags add column items jsonb not null default '[]'::jsonb
  check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 5 and octet_length(items::text) <= 4000);
comment on column public.brags.items is '굿즈 자랑 사진 속 굿즈(최대 5개): [{"ko": 한국어 이름, "ja": [메루카리 검색 단어…]}]. 찾아보기 창에서 단어를 빼며 넓혀 찾는다';
grant select (items), insert (items), update (items) on public.brags to authenticated;
grant select (items) on public.brags to anon;
update public.brags set items = jsonb_build_array(jsonb_build_object('ko', name_ko, 'ja', coalesce(to_jsonb(regexp_split_to_array(name_ja, '\s+')), '[]'::jsonb)))
  where kind = 'brag' and name_ko is not null and items = '[]'::jsonb;
