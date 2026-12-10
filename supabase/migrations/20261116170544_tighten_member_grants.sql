-- 기본 권한 때문에 anon/authenticated가 모든 테이블에 전체 권한(TRUNCATE 포함)을 받아 있었다.
-- RLS가 행은 막지만, 컬럼 단위 제한(예: 약관 동의 시각은 못 바꿈)이 무력해지므로 전부 거두고 필요한 것만 다시 준다.

revoke all on public.profiles, public.user_consents, public.genres, public.user_genres, public.threads_links
  from anon, authenticated;

grant select on public.profiles to anon, authenticated;
grant update (nickname, avatar_url, onboarded_at) on public.profiles to authenticated;

grant select, insert on public.user_consents to authenticated;
grant update (marketing_opt_in, marketing_updated_at) on public.user_consents to authenticated;

grant select on public.genres to anon, authenticated;

grant select, insert, delete on public.user_genres to authenticated;

grant select on public.threads_links to anon, authenticated;
grant delete on public.threads_links to authenticated;

-- 앞으로 만드는 테이블은 자동으로 권한을 주지 않는다. 마이그레이션마다 필요한 권한을 직접 적는다.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated, public;
