-- 관리자 통계: 날짜별 링크 클릭(dailyClicks)을 더한다(대시보드 추이 그래프).
-- 관리자 통계를 DB에서 모아 센다. 예전에는 기록을 통째로 받아 서버 코드에서 셌는데,
-- Supabase API는 한 번에 1000행까지만 돌려줘서 기록이 쌓이면 최근 것부터 조용히 빠졌다.
-- 기록 읽기 권한(RLS: 운영자만)을 그대로 따르므로 security invoker로 둔다.
create or replace function public.admin_event_stats(since timestamptz)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with e as (
    select kind::text as kind, source::text as source, page, post_id, item_id, place_id, schedule_id, brag_id, market, query, result_count,
           (created_at at time zone 'Asia/Seoul')::date::text as day
    from public.events
    where created_at >= since
  ),
  top as (
    select 'visitSources' as k, source as key, count(*) as n from e where kind = 'visit' group by source
    union all select 'viewSources', source, count(*) from e where kind = 'view' and schedule_id is null group by source
    union all select 'landings', coalesce(page, 'other'), count(*) from e where kind = 'visit' group by coalesce(page, 'other')
    union all select 'dailyVisits', day, count(*) from e where kind = 'visit' group by day
    union all select 'dailyViews', day, count(*) from e where kind = 'view' and schedule_id is null group by day
    union all select 'dailyClicks', day, count(*) from e where kind = 'click' group by day
    union all select 'favorites', query, count(*) from e where kind = 'favorite' and query is not null group by query
    union all select 'markets', market, count(*) from e where kind = 'market' and market is not null group by market
    union all select 'marketBrags', market, count(distinct brag_id) from e where kind = 'market' and market is not null group by market
  ),
  ids as (
    select 'postViews' as k, post_id as id, count(*) as n from e where kind = 'view' and schedule_id is null and post_id is not null group by post_id
    union all select 'postClicks', post_id, count(*) from e where kind = 'click' and post_id is not null group by post_id
    union all select 'itemClicks', item_id, count(*) from e where kind = 'click' and item_id is not null group by item_id
    union all select 'placeRoutes', place_id, count(*) from e where kind = 'route' and place_id is not null group by place_id
    union all select 'scheduleViews', schedule_id, count(*) from e where kind = 'view' and schedule_id is not null group by schedule_id
    union all select 'scheduleSaves', schedule_id, count(*) from e where kind = 'save' and schedule_id is not null group by schedule_id
    union all select 'scheduleCalendars', schedule_id, count(*) from e where kind = 'calendar' and schedule_id is not null group by schedule_id
  ),
  ids_ranked as (
    select *, row_number() over (partition by k order by n desc, id) as r from ids
  )
  select jsonb_build_object(
    'totals', coalesce((select jsonb_object_agg(kind, n) from (select kind, count(*) as n from e group by kind) t), '{}'::jsonb),
    'groups', coalesce((select jsonb_object_agg(k, v) from (select k, jsonb_object_agg(key, n) as v from top where key is not null group by k) t), '{}'::jsonb),
    'ids', coalesce((select jsonb_object_agg(k, v) from (select k, jsonb_object_agg(id::text, n) as v from ids_ranked where r <= 50 group by k) t), '{}'::jsonb),
    'searches', coalesce((select jsonb_agg(jsonb_build_object('query', q, 'count', n, 'zero', z)) from (
        select lower(trim(query)) as q, count(*) as n, bool_or(result_count = 0) as z
        from e where kind = 'search' and query is not null group by lower(trim(query))
        order by bool_or(result_count = 0) desc, count(*) desc limit 30) t), '[]'::jsonb),
    'marketQueries', coalesce((select jsonb_agg(jsonb_build_object('query', query, 'count', n)) from (
        select query, count(*) as n from e where kind = 'market' and market = 'mercaring' and query is not null
        group by query order by count(*) desc limit 10) t), '[]'::jsonb)
  );
$$;
comment on function public.admin_event_stats(timestamptz) is '관리자 통계: 이 시각 이후 기록을 DB에서 모아 센다(API 1000행 제한을 피하려고). 기록 읽기 권한(RLS: 운영자만)을 그대로 따른다';
revoke execute on function public.admin_event_stats(timestamptz) from public, anon;
grant execute on function public.admin_event_stats(timestamptz) to authenticated;
