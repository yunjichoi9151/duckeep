# 덕킵 앱 계획

웹(duckeep.com)은 그대로 두고, 같은 데이터·같은 계정을 쓰는 iOS·안드로이드 앱을 만든다.

## 정한 것 (2026-12-16)

| 항목 | 결정 |
| --- | --- |
| 기술 | Expo SDK 58(React Native 0.88, React 19.3), Expo Router |
| 위치 | `apps/mobile` (`@duckeep/mobile`), `@duckeep/shared`를 웹과 같이 쓴다 |
| 디자인 | 옷본 `@otbon/react-native` + 덕킵 브랜드 토큰(`apps/mobile/otbon.config.json`, 웹과 같은 값). 밝은 화면만 |
| 스토어 | 지금은 내지 않는다. 웹에서 사용자를 모은 뒤 Google Play 먼저(테스터 12명·14일을 웹 사용자로), 반응이 있으면 App Store(이때 Apple 로그인) |
| 웹 | 같이 유지한다. 앱에 아직 없는 화면(로그인·작성·검색)은 웹을 앱 안 브라우저로 연다 |
| 화면 구조 | 하단 탭바 홈 · 일정 · ＋ · 찾기 · 내 정보. 가운데 ＋는 "올리기" 시트(일정 / 굿즈 자랑)를 연다 |

## 순서 (2026-12-16 정함)

개발자 계정 비용(Apple 연 99달러, Google 25달러)은 사용자가 생긴 뒤에 쓴다. 앱 개발·시험은 계정 없이 시뮬레이터와 Expo Go로 한다.

1. 웹 회원 기능 공개: Netlify 환경변수(카카오·네이버), 약관 시행일, 네이버 검수 신청
2. 웹에서 사람 모으기: 일정·자랑 글을 먼저 채우고 스레드·카드뉴스로 알림
3. 그동안 앱을 계속 개발(아래 단계 2~4)
4. 사용자가 생기면 Google Play(25달러) — 웹 사용자 중 테스터 모집
5. 반응이 있으면 App Store(연 99달러) — Apple 로그인 붙이기

## 앱 단계

1. **뼈대** (지금): 탭바, 홈(최애 칩·이번 주 일정·굿즈 자랑·덕질템), 일정(주간 날짜 줄·종류 칩), 일정 상세, 자랑 상세, 올리기 시트. 데이터는 읽기만.
2. **앱 로그인** (카카오·네이버 완료, Apple은 개발자 계정 뒤): 웹의 서버 로그인(`/auth/{kakao,naver}/start?app=…&redirect=duckeep://auth`)을 앱 안 브라우저로 열고, 서버는 로그인 쿠키 대신 일회용 코드를 `duckeep://auth?code=…`로 돌려준다. 앱은 처음 만든 비밀 값(verifier)과 함께 `/api/app-login`에 보내 Supabase 일회용 로그인 값을 받는다(PKCE, `apps/web/src/lib/app-login.ts`, 표 `app_login_codes`). 처음이면 앱에서 활동명·만 14세·약관 동의로 가입을 마무리한다. iOS 심사 때문에 **Apple로 로그인**도 넣어야 한다(아래) — Apple 개발자 계정이 있어야 설정할 수 있다.
3. **쓰기**: 좋아요·찜, 일정 올리기, 굿즈 자랑 올리기(사진 고르기·위치 정보 지우기), 신고, **사용자 차단**.
4. **찾기·내 정보**: 검색, 찜 목록, 내 글, 활동명, 탈퇴.
5. **출시 준비**: 앱 아이콘(1024px)·스플래시, 개인정보 처리방침·약관 링크, 스토어 스크린샷, EAS Build로 시험 배포(TestFlight·내부 테스트) → 심사.

## 스토어 심사에서 걸릴 것

- **Apple 로그인(App Review Guidelines 4.8)**: 카카오·네이버 같은 소셜 로그인으로 계정을 만들면, 이름·이메일만 받고 이메일을 숨길 수 있는 로그인을 하나 더 줘야 한다. 실제로는 "Apple로 로그인"을 넣으라는 거절이 많다. 2단계에서 같이 넣는다.
- **사용자가 올리는 글(1.2)**: 신고뿐 아니라 사용자 차단, 운영자 연락 방법이 있어야 한다. 신고·자동 가림은 이미 있고, 차단은 3단계에서 만든다.
- **계정 삭제(5.1.1)**: 앱 안에서 탈퇴할 수 있어야 한다. 웹 `/me`에 있는 탈퇴를 4단계에서 앱 화면으로 옮긴다.
- 스레드 아이디 인증·쿠팡 파트너스 링크 표시는 웹과 같은 규칙을 따른다.

## 준비할 계정

만드는 방법은 [store-setup.md](store-setup.md).

| 계정 | 비용 | 언제 |
| --- | --- | --- |
| Apple Developer Program | 연 $99 | 3단계 전(TestFlight 시험부터 필요) |
| Google Play Console | 한 번 $25 | 3단계 전 |
| Expo 계정(EAS) | 무료로 시작 | 시험 배포 때 |

개인으로 등록하면 스토어 판매자 이름에 본명이 나온다. 이메일은 사이트에 드러내지 않는 원칙대로 지원용 주소를 따로 만든다.

## 개발 서버

```bash
pnpm install
cp apps/mobile/.env.example apps/mobile/.env.local   # 웹 .env.local의 Supabase URL·공개 키와 같은 값
pnpm dev:mobile                                       # otbon build 후 expo start
```

폰에 Expo Go를 깔고 QR을 찍으면 바로 열린다. iOS 시뮬레이터는 `i`, 안드로이드 에뮬레이터는 `a`.

### 로그인 시험

카카오·네이버는 미리 등록한 콜백 주소로만 돌아온다. 그래서 개발 중에는 등록해 둔 `http://localhost:3000`으로 시험한다.

- **iOS 시뮬레이터(가장 쉬움)**: `apps/mobile/.env.local`의 `EXPO_PUBLIC_SITE_URL=http://localhost:3000`, `pnpm dev:web`과 `pnpm dev:mobile`을 같이 켜고 `i`. 시뮬레이터는 맥의 localhost를 그대로 쓴다.
- **안드로이드 에뮬레이터**: 같은 설정에 `adb reverse tcp:3000 tcp:3000`을 한 번 실행하면 에뮬레이터 안의 localhost:3000이 맥으로 이어진다.
- **실제 폰(Expo Go)**: 폰에서는 맥의 localhost가 안 보인다. 웹을 배포한 뒤 `https://www.duckeep.com`으로 시험한다(배포 환경변수는 docs/launch-checklist.md).
