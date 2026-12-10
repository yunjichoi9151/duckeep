-- 방문자 검색. "우사기"처럼 캐릭터·작품·상품 이름으로 공개 게시물을 찾는다.
-- 게시물 제목·요약, 태그 이름·다른 표기, 아이템 이름·메모·판매처를 함께 본다.
-- security invoker라서 부르는 사람의 RLS가 그대로 적용된다(방문자는 공개 게시물만).

create or replace function public.search_posts(q text)
returns setof public.posts
language sql
stable
security invoker
set search_path = ''
as $$
  with term as (
    select '%' || replace(replace(replace(btrim(q), '\', '\\'), '%', '\%'), '_', '\_') || '%' as pattern
  )
  select p.*
  from public.posts p, term t
  where p.status = 'published'
    and char_length(btrim(q)) between 1 and 100
    and (
      p.title ilike t.pattern
      or p.summary ilike t.pattern
      or exists (
        select 1
        from public.post_tags pt
        join public.tags g on g.id = pt.tag_id
        where pt.post_id = p.id
          and (g.name ilike t.pattern or exists (select 1 from unnest(g.aliases) a where a ilike t.pattern))
      )
      or exists (
        select 1
        from public.items i
        where i.post_id = p.id
          and (i.title ilike t.pattern or i.note ilike t.pattern or i.seller ilike t.pattern)
      )
    )
  order by p.published_at desc
  limit 50;
$$;

comment on function public.search_posts(text) is '방문자 검색. 공개 게시물만, 최신순 50개까지';
revoke execute on function public.search_posts(text) from public;
grant execute on function public.search_posts(text) to anon, authenticated;
