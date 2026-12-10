-- 검색이 정보 아이템의 글과 복사용 문구(일본어 검색어 등)도 찾도록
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
          and (
            i.title ilike t.pattern or i.note ilike t.pattern or i.seller ilike t.pattern
            or i.body ilike t.pattern
            or exists (select 1 from unnest(i.copy_texts) c where c ilike t.pattern)
          )
      )
    )
  order by p.published_at desc
  limit 50;
$$;
