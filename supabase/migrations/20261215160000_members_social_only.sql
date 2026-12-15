-- 회원은 카카오·스레드로 로그인한 사람만 될 수 있다.
-- 카카오 가입을 받으려고 "Allow new users to sign up"을 켜면 이메일로도 계정을 만들 수 있게 되므로, 그 계정은 회원(profiles)이 못 되게 막는다.
drop policy "자기 회원 정보만 만든다" on public.profiles;
create policy "카카오·스레드로 로그인한 사람만 회원이 된다" on public.profiles for insert to authenticated
  with check (
    id = (select auth.uid())
    and coalesce((select auth.jwt()) -> 'app_metadata' -> 'providers', '[]'::jsonb) ?| array['kakao', 'custom:threads']
  );
