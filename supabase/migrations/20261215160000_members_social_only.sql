-- 회원은 카카오·네이버(·스레드)로 로그인한 사람만 될 수 있다.
-- 카카오 가입을 받으려고 "Allow new users to sign up"을 켜면 이메일로도 계정을 만들 수 있게 되므로, 그 계정은 회원(profiles)이 못 되게 막는다.
-- 네이버 계정은 덕킵 서버가 만들며 app_metadata.login = 'naver'를 붙인다(Supabase가 providers를 email로 덮어써서 따로 둔다).
-- app_metadata는 사용자가 바꿀 수 없다. 앱의 isSocialLogin()과 같은 기준.
drop policy "자기 회원 정보만 만든다" on public.profiles;
create policy "소셜 로그인한 사람만 회원이 된다" on public.profiles for insert to authenticated
  with check (
    id = (select auth.uid())
    and (
      coalesce((select auth.jwt()) -> 'app_metadata' -> 'providers', '[]'::jsonb) ?| array['kakao', 'custom:threads']
      or (select auth.jwt()) -> 'app_metadata' ->> 'login' = 'naver'
    )
  );
