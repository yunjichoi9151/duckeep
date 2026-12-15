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
- **Allow new users to sign up: 끔** — 운영자 계정 말고는 아무도 가입할 수 없게
- 카카오·Google 등 소셜 로그인은 쓰지 않으므로 꺼 둔다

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
