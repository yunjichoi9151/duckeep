# 처음 설정

코드는 준비돼 있다. 아래 설정을 마치면 관리자 로그인까지 된다. 대시보드 위쪽 프로젝트 이름이 `duckeep-app`인지 먼저 확인한다(예전 `duckeep` 프로젝트와 헷갈리기 쉽다).
비밀 값(Supabase 시크릿 키)은 `.env.local`에만 넣고, 채팅·코드·커밋에 붙여 넣지 않는다.

- Supabase 프로젝트: `duckeep-app` (ref `lukkomyxznkuqonsxbqm`, 서울)

## 1. 환경 변수

```bash
cp apps/web/.env.example apps/web/.env.local
```

URL과 공개 키는 채워져 있다. `SUPABASE_SECRET_KEY`는 방문·클릭·길찾기·검색 기록(통계)에 쓴다. 기록은 운영 배포(Netlify 환경변수 `RECORD_EVENTS`를 Production에만 `true`)에서만 남기므로 개발 서버와 미리보기 배포, 로그인한 운영자의 방문은 통계에 섞이지 않는다.

시크릿 키 넣는 법:
1. Supabase 대시보드(`duckeep-app`) > Project Settings > **API Keys**
2. **Secret keys**의 `default` 옆 눈 모양을 눌러 보이게 한 뒤 복사(`sb_secret_`로 시작)
3. `apps/web/.env.local`의 `SUPABASE_SECRET_KEY=` 뒤에 붙여 넣고 저장
4. `pnpm dev:web`을 다시 켠다
배포할 때는 Netlify 환경 변수에 같은 이름으로 넣는다. 이름에 `NEXT_PUBLIC_`를 붙이지 않는다.

## 2. Supabase 로그인 설정 (대시보드)

Authentication > **Sign In / Providers**
- Email: 켬
- **Allow new users to sign up: 끔** — 이메일로는 아무도 가입할 수 없게. 회원(카카오·네이버) 계정은 덕킵 서버가 비밀 키로 만들어서 꺼 둔 채로 된다
- Supabase의 카카오·Google 등 기본 소셜 로그인은 쓰지 않으므로 꺼 둔다(카카오·네이버는 5번)

Authentication > **URL Configuration**
- Site URL: 개발 중 `http://localhost:3000`, 배포 후 `https://www.duckeep.com`
- Redirect URLs에 추가: `http://localhost:3000/**` (배포 후 `https://www.duckeep.com/**`, `https://duckeep.com/**`도)
  - 로그인 메일의 링크가 `/admin/auth/callback`으로 돌아오려면 이 주소가 허용돼야 한다

메일 템플릿은 고치지 않는다. 기본 메일 서버를 쓰는 동안에는 템플릿이 잠겨 있고, 기본 "Sign in" 링크로 로그인한다.
기본 메일은 시간당 몇 통으로 제한되지만 운영자 한 명이면 충분하다.

## 3. 운영자 계정 만들기

1. Authentication > **Users** > Add user > Create new user
   - 운영자 이메일 입력, "Auto Confirm User" 체크 (비밀번호는 쓰지 않으니 아무 긴 값)
2. SQL Editor에서 운영자 표시를 붙인다. 이메일만 바꿔서 실행:

```sql
update auth.users
set raw_app_meta_data = raw_app_meta_data || '{"role": "admin"}'::jsonb
where email = '운영자@이메일';
```

3. http://localhost:3000/admin 에서 이메일을 넣고 **로그인 링크 받기**. 메일의 **Sign in**을 같은 브라우저에서 누른다.

`app_metadata`는 사용자가 스스로 바꿀 수 없어서, 이 표시가 있는 계정만 관리 화면과 DB 쓰기 권한을 얻는다.

## 4. 나중에 할 것

- 네이버 지도(지도 페이지 "국내" 탭, 기본 탭)와 주소로 좌표 찾기: 키가 없으면 국내는 목록만 보인다. 넣는 법:
  1. 네이버 클라우드 플랫폼(ncloud.com)에 가입·로그인한다. 대표 계정 1개에 한해 지도 무료 이용량이 있다.
  2. 콘솔 > Services > AI·NAVER API(Application Service) > Maps > Application 등록.
  3. 이름 `duckeep`, API 선택: **Dynamic Map**과 **Geocoding**, 서비스 환경 Web 서비스 URL: `http://localhost:3000`, `https://duckeep.com`, `https://www.duckeep.com`.
  4. 등록한 Application의 인증 정보에서 Client ID → `.env.local`의 `NEXT_PUBLIC_NAVER_MAP_KEY_ID`, Client Secret → `NAVER_MAP_KEY`(비밀, 서버 전용).
  5. 콘솔의 이용 한도 설정에서 일/월 상한을 걸어 둔다(무료 이용량 안으로).
- 구글 지도(지도 페이지의 핀 지도): 키가 없으면 지도 없이 장소 목록만 보인다. 넣는 법:
  1. Google Cloud 콘솔에서 프로젝트를 만들고 결제 계정을 연결한다(월 무료 한도 안에서는 0원).
  2. API 및 서비스 > 라이브러리에서 **Maps JavaScript API**를 켠다.
  3. 사용자 인증 정보 > API 키 만들기 → 키 제한: 애플리케이션 제한 "웹사이트"에 `http://localhost:3000/*`, `https://duckeep.com/*`, `https://www.duckeep.com/*`, API 제한은 Maps JavaScript API만.
  4. Google Maps Platform > 지도 관리(Map Management)에서 JavaScript·벡터 지도 ID를 만든다.
  5. `.env.local`의 `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, `NEXT_PUBLIC_GOOGLE_MAP_ID`에 넣고 개발 서버를 다시 켠다. 배포할 때는 Netlify 환경 변수에도 넣는다.
- 쿠팡 파트너스: 키가 없어도 파트너스 사이트에서 만든 링크(`link.coupang.com/a/…`)를 아이템 주소에 붙이면 수익이 잡힌다. 자동 변환·상품 찾기를 켜려면:
  1. 파트너스에서 최종 승인을 받은 뒤 추가기능 > 오픈 API에서 Access Key와 Secret Key를 발급한다.
  2. `.env.local`(배포 때는 Netlify 환경 변수)에 `COUPANG_ACCESS_KEY`, `COUPANG_SECRET_KEY`를 넣는다. 둘 다 비밀, 서버 전용이라 `NEXT_PUBLIC_`을 붙이지 않는다. 필요하면 `COUPANG_SUB_ID`도.
  3. 개발 서버를 다시 켜고 관리 > 프로필·시리즈에서 "API 연결됨"을 확인한다.
  4. 쿠팡은 호출이 많으면 키를 막을 수 있어서, 코드에서 한 시간에 20번까지만 부른다.
- 배포: Netlify에 저장소를 연결한다(Base directory는 비우고 Package directory는 `apps/web`, 빌드 설정은 `apps/web/netlify.toml`). 환경 변수를 넣고 `NEXT_PUBLIC_SITE_URL`은 `https://www.duckeep.com`. 도메인 www.duckeep.com이 기본, duckeep.com은 www로 넘긴다. 공개 값(`NEXT_PUBLIC_`)에는 "Contains secret values"를 체크하지 않는다(빌드 결과물에 들어가는 값이라 비밀 검사에 걸린다).

## 5. 회원 로그인 켜기 (카카오·네이버)

회원 기능(로그인·내 정보·일정 올리기·굿즈 자랑·좋아요·신고·찜 동기화)은 만들어져 있고, 환경 변수를 켜기 전에는 화면에 나오지 않는다.
마이그레이션(`members_social_only`, `brags` 등)은 2026-12-16에 적용했다.

### 카카오

Supabase의 기본 카카오 로그인은 이메일·프로필 사진·닉네임을 늘 요청해서(이메일은 비즈 앱 전환이 필요) 쓰지 않는다. 네이버처럼 덕킵 서버가 받는다(`lib/social-login.ts`, `/auth/kakao/start`, `/auth/kakao/callback`). Supabase 대시보드에서 할 일은 없고, **Allow new users to sign up은 꺼 둔 채로 둔다**(계정은 서버 비밀 키로 만든다).

1. [Kakao Developers](https://developers.kakao.com) > 앱 > 앱 생성: 앱 이름 `Duckeep`, 회사명 `Duckeep`(사업자가 없으면 서비스 이름), 카테고리, 앱 아이콘(선택, 로그인 동의 화면에 보임).
2. 앱 > 플랫폼 키 > **REST API 키** 상세:
   - 카카오 로그인 리다이렉트 URI: `https://www.duckeep.com/auth/kakao/callback`, `http://localhost:3000/auth/kakao/callback`
   - 클라이언트 시크릿: 코드 만들고 사용 ON
3. 제품 설정 > 카카오 로그인 > 일반: 사용 설정 ON.
4. 카카오 로그인 > 동의항목: 닉네임만 "선택 동의"(목적: 회원 식별). 덕킵은 닉네임도 저장하지 않는다. 나머지는 끈다.
5. `.env.local`과 Netlify 환경 변수:
   - `KAKAO_LOGIN_CLIENT_ID`(REST API 키), `KAKAO_LOGIN_CLIENT_SECRET`(서버 전용, Netlify에서 "Contains secret values" 체크)
   - `NEXT_PUBLIC_KAKAO_LOGIN=true`(비밀 아님)
6. 카카오 계정은 Supabase Users에 `k-…@kakao-login.duckeep.com`(회원 번호를 해시한 내부용 주소)으로 보인다.

### 네이버

Supabase가 네이버를 기본으로 지원하지 않아서, 카카오와 같이 덕킵 서버가 받는다(`lib/social-login.ts`, `/auth/naver/start`, `/auth/naver/callback`). Supabase 대시보드에서 할 일은 없다.

1. [네이버 개발자센터](https://developers.naver.com) > Application > 애플리케이션 등록.
   - 이름 `Duckeep`, 사용 API **네이버 로그인**, 제공 정보는 **별명**만(덕킵은 회원 번호만 쓰고 별명도 저장하지 않는다)
   - 환경 PC 웹, 서비스 URL `https://www.duckeep.com`
   - Callback URL: `https://www.duckeep.com/auth/naver/callback`, `http://localhost:3000/auth/naver/callback`
2. 받은 값을 `.env.local`과 Netlify 환경 변수에:
   - `NAVER_LOGIN_CLIENT_ID`, `NAVER_LOGIN_CLIENT_SECRET` (서버 전용. `NEXT_PUBLIC_`을 붙이지 않는다. Secret은 Netlify에서 "Contains secret values" 체크)
   - `NEXT_PUBLIC_NAVER_LOGIN=true`
3. 검수 전에는 개발자센터 > 멤버 관리에 넣은 네이버 아이디로만 로그인된다. 시험해 본 뒤 **검수 요청**(서비스 화면·로그인 버튼 캡처)을 넣는다.
4. 네이버 계정은 Supabase Users에 `n-…@naver-login.duckeep.com`(회원 번호를 해시한 내부용 주소)으로 보인다. 이 주소로는 메일이 오가지 않는다.

### 스레드 (사업자등록 뒤)

스레드 로그인을 일반 사용자에게 열려면 메타 앱 심사와 **비즈니스 인증(사업자)**이 필요해서 지금은 꺼 둔다. 코드와 아래 설정 자리만 남겨 둔다.

1. Meta for Developers에서 Threads API 사용 사례로 앱을 만들고, 비즈니스 인증 뒤 `threads_basic` 고급 권한 심사를 받는다.
2. Supabase > Sign In / Providers > New Provider > Manual configuration(OAuth2):
   - 이름 `custom:threads`, Client ID·Secret은 Threads 앱 값
   - Authorization URL `https://threads.com/oauth/authorize`, Token URL `https://graph.threads.net/oauth/access_token`, UserInfo URL `https://graph.threads.net/v1.0/me?fields=id,username`
   - Scopes `threads_basic`, **email optional** 켜기
3. `NEXT_PUBLIC_THREADS_LOGIN=true` → 다시 배포.

### 켠 뒤 확인

- /login에서 카카오·네이버로 각각 로그인 → 활동명·만 14세·약관 → /me
- 일정 올리기 → 일정 화면에 "○○ 님이 올린 일정", 좋아요·신고
- 굿즈 자랑 사진 올리기 → /brag
- 다른 기기에서 로그인하면 찜이 이어지는지
- 관리 > 신고에서 처리, /me에서 탈퇴
