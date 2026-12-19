-- 운영자가 인증 앱(TOTP)을 등록했으면, 코드까지 확인한 로그인(aal2)에서만 운영자로 본다.
-- 등록 전에는 지금처럼 로그인만으로 된다. auth.mfa_factors는 일반 권한으로 못 읽어 private의 security definer 함수로 확인한다.
create or replace function private.admin_mfa_ok()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt()) ->> 'aal', 'aal1') = 'aal2'
      or not exists (
        select 1 from auth.mfa_factors f
        where f.user_id = (select auth.uid()) and f.status = 'verified'
      );
$$;
comment on function private.admin_mfa_ok() is '인증 앱을 등록한 계정이면 코드 확인(aal2)까지 마쳤는지. 등록 안 했으면 true';
revoke execute on function private.admin_mfa_ok() from public;
grant execute on function private.admin_mfa_ok() to anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin', false)
     and (select private.admin_mfa_ok());
$$;
comment on function public.is_admin() is '지금 요청이 운영자 계정인지(인증 앱을 등록했으면 코드 확인까지). RLS 정책에서 쓴다.';
