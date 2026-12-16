# 웹 알림

로그인한 회원이 기기마다 켜는 웹 알림(Web Push). 앱 없이 브라우저와 아이폰 홈 화면 덕킵에서 받는다.

## 무엇을 보내나

| 알림 | 언제 | 대상 일정 |
| --- | --- | --- |
| 새 일정 알림 | 5분마다 확인, 회원별로 묶어 한 통. 보낸 뒤 30분은 쉬고 쌓인 것을 다음에 묶음. 밤 10시~아침 9시 5분은 보내지 않음 | 관심 작품 태그가 붙은 일정이 새로 공개되면(최근 36시간, 끝나지 않은 일정) |
| 아침 브리핑 | 매일 9시(한국), 한 통으로 묶음 | 오늘 열리는 하루짜리 일정. 기간이 긴 일정은 저장했으면 오픈 날·마감 3일 전·마감 날, 관심 작품이기만 하면 오픈 날만. 밤사이 공개된 새 일정도 같이 |
| 10분 전 알림 | 5분마다 확인, 일정마다 한 통 | 시작 시각(`starts_at`)이 있는 하루짜리 국내·온라인 일정 |

- 받는 사람: 그 일정을 저장했거나, 일정 태그(캐릭터면 속한 작품까지)를 관심 작품으로 고른 회원
- 회원은 `/notifications`에서 세 종류를 따로 끌 수 있다(`notification_settings`: briefing, soon, fresh)
- 같은 알림은 `push_log`로 한 번만 보낸다. 새 일정은 일정마다 `new:<id>`, 쉬는 시간은 `fresh:<시각>`으로 남긴다
- 공연 예매처럼 오픈 시각이 따로 중요한 건 "예매 오픈"을 일정으로 따로 올려야 10분 전 알림이 간다

## 구조

- `public/sw.js`: 알림을 띄우고, 누르면 해당 페이지를 연다(페이지 저장은 하지 않음)
- `/api/push/subscribe`: 기기 알림 주소 저장·삭제(서버 비밀 키로만 `push_subscriptions`에 씀)
- `/api/push/test`: 내 기기로 시험 알림
- `/api/push/run?task=briefing|soon|fresh`: Supabase 예약 작업(`push-briefing`, `push-soon`, `push-fresh`)이 `pg_net`으로 부른다
- `lib/push-plan.ts`: 누구에게 무엇을 보낼지 정한다
- `lib/browser-env.ts`: 접속 환경(앱 안 브라우저·아이폰·안드로이드·PC) 판별. 알림 안내가 환경마다 다르다
  - 개발 서버에서는 `/notifications?env=threads-android`, `instagram-ios`, `kakaotalk-android`, `safari-ios`, `home-ios`, `old-ios`, `nopush-android`처럼 다른 환경 안내를 미리 볼 수 있다

## 아이폰

- 아이폰은 홈 화면에 추가한 덕킵에서만 알림을 받는다(iOS 16.4 이상)
- 홈 화면 덕킵은 Safari와 쿠키가 따로다. iOS 17.2부터는 홈 화면에 추가할 때 로그인 쿠키가 복사되므로, 안내는 "Safari에서 로그인 → 홈 화면에 추가" 순서다
- 홈 화면 덕킵 안에서 바로 로그인하는 것은 보장하지 않는다(카카오톡·네이버 앱을 거치면 Safari에서 끝날 수 있다). 로그인이 풀리면 "아이콘 삭제 → Safari에서 로그인 → 다시 추가"로 안내한다
- Safari에서 끝난 로그인을 번호로 넘겨받는 방식은 검토했지만 넣지 않았다: 번호를 남에게 알려 주도록 속이면 남이 그 계정으로 로그인할 수 있어서

## 켜는 법(처음 한 번)

1. 맥에서 패키지 설치: 저장소 루트에서 `pnpm install` (web-push 추가)
2. VAPID 키 만들기(맥 터미널): `cd apps/web && npx web-push generate-vapid-keys`
3. 예약 작업 비밀값 만들기: `openssl rand -hex 32`
4. Netlify 환경변수
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` = 2의 Public Key (비밀 표시 하지 않음)
   - `VAPID_PRIVATE_KEY` = 2의 Private Key (비밀로 표시)
   - `PUSH_CRON_SECRET` = 3의 값 (비밀로 표시)
   - 선택: `VAPID_SUBJECT` (기본 `https://www.duckeep.com/contact`)
5. Supabase 대시보드 → SQL Editor에서 3의 값을 Vault에 넣기:
   `select vault.create_secret('<3의 값>', 'push_cron_secret');`
   값이 없으면 예약 작업은 아무것도 하지 않는다
6. 다시 배포한 뒤 `/notifications`에서 켜고 시험 알림 확인

로컬 개발용 키는 `apps/web/.env.local`에 따로 들어 있다(배포용과 다른 키를 써도 된다. 다만 키를 바꾸면 그 키로 구독한 기기는 다시 켜야 한다).
