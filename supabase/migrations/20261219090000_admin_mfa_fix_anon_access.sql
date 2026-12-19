-- 고침: anon은 private 스키마를 못 써서 is_admin()이 방문자 요청에서 오류가 났다.
-- is_admin()을 security definer로 두고(자기 토큰과 자기 인증 앱 등록 여부만 본다) private 함수는 지운다.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin', false)
     and (
       coalesce((select auth.jwt()) ->> 'aal', 'aal1') = 'aal2'
       or not exists (
         select 1 from auth.mfa_factors f
         where f.user_id = (select auth.uid()) and f.status = 'verified'
       )
     );
$$;
comment on function public.is_admin() is '지금 요청이 운영자 계정인지(인증 앱을 등록했으면 코드 확인까지). RLS 정책에서 쓴다. 자기 토큰·자기 인증 앱만 보므로 security definer';
revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;
drop function if exists private.admin_mfa_ok();
