-- 앱 로그인 교환표.
-- 앱이 카카오·네이버 로그인을 웹 서버 흐름(/auth/<서비스>/start?app=...)으로 마치면, 서버는 로그인 쿠키 대신
-- 짧게 쓰는 일회용 코드를 만들어 앱 주소(duckeep://auth?code=...)로 돌려준다.
-- 앱은 처음에 만든 비밀 값(verifier)과 함께 코드를 /api/app-login에 보내야만 로그인 값(token_hash)을 받는다(PKCE).
-- 다른 앱이 duckeep:// 주소를 가로채도 verifier가 없으면 쓸 수 없다.
-- 서버 비밀 키로만 읽고 쓴다: RLS를 켜고 정책을 두지 않으며, 공개·회원 역할의 권한도 뺀다.
create table public.app_login_codes (
  code_hash text primary key,           -- 코드의 sha256(코드 자체는 저장하지 않는다)
  challenge text not null,              -- verifier의 sha256(base64url)
  token_hash text not null,             -- Supabase 일회용 로그인 값(magiclink)
  expires_at timestamptz not null default now() + interval '2 minutes',
  created_at timestamptz not null default now()
);

alter table public.app_login_codes enable row level security;
revoke all on public.app_login_codes from anon, authenticated;

comment on table public.app_login_codes is '앱 로그인 일회용 코드(PKCE). 서버 비밀 키로만 쓴다. 2분 뒤 만료, 쓰면 바로 지운다';

-- 쓰지 않고 남은 코드는 매시간 지운다
select cron.schedule('delete-expired-app-login-codes', '17 * * * *', $$delete from public.app_login_codes where expires_at < now()$$);
