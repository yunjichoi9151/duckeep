# 스토어 개발자 계정 만들기

앱을 iOS·안드로이드에 내려면 Apple Developer Program과 Google Play Console 계정이 있어야 한다. 둘 다 **개인**으로 등록한다(사업자 등록 없음).
비밀 값(.p8 키, 서비스 계정 JSON)은 채팅·코드·커밋에 붙여 넣지 않고 `.env.local`이나 EAS 비밀 값에만 둔다.

## 미리 알아 둘 것

| | Apple | Google Play |
| --- | --- | --- |
| 비용 | 연 99달러(결제 화면에 원화로 나옴) | 한 번 25달러 |
| 스토어에 보이는 이름 | 본명(판매자) | 본명과 나라(개인 계정) |
| 이메일 | 사이트에 공개되지 않음 | **개발자 이메일이 스토어에 공개됨** → 지원용 주소를 따로 만든다 |
| 출시 전 조건 | TestFlight로 시험 후 심사 | **비공개 테스트 12명 이상, 14일 연속** 뒤에야 정식 출시 신청 가능 |
| 준비물 | 2단계 인증을 켠 Apple 계정, 본인 명의 카드 | 신분증, 본인 명의 카드, **실제 안드로이드 폰**(기기 인증) |

- 개인 이메일을 드러내지 않으려면 `duckeep.help@gmail.com`처럼 덕킵 전용 주소를 먼저 만든다(스토어 지원 이메일, Play 개발자 이메일에 쓴다).
- Google Play의 12명·14일은 출시 일정에 가장 크게 걸린다. 시험해 줄 사람(안드로이드 폰 사용자, Gmail 계정)을 미리 모은다. 내부 테스트 트랙은 14일에 세지 않는다.

## 1. Apple Developer Program

### 가입
1. Apple 계정의 이름이 **본명**인지 확인한다(별명이면 승인이 늦어진다). 설정 > 내 이름 > 로그인 및 보안에서 **2단계 인증**이 켜져 있는지 확인한다.
2. 아이폰(또는 Apple Silicon 맥)에 **Apple Developer** 앱을 설치한다. 웹보다 앱으로 하는 쪽이 본인 확인이 빠르다.
3. 앱 > Account 탭 > 로그인 > 약관 동의 > **Enroll Now**.
4. 개인(Individual)으로 이름·전화·주소를 넣는다. 처음부터 끝까지 같은 기기에서 한다.
5. 본인 명의 카드로 결제. 보통 하루 안에 승인 메일이 온다. 24시간이 지나도 안 오면 Apple 지원에 등록 ID를 적어 문의한다.

### 덕킵 앱 설정 (가입 승인 뒤)
1. [developer.apple.com/account](https://developer.apple.com/account) > **Certificates, Identifiers & Profiles** > Identifiers > ＋ > App IDs > App
   - Description: `Duckeep`
   - Bundle ID: Explicit, `com.duckeep.app` (앱 설정 `apps/mobile/app.json`과 같아야 한다)
   - Capabilities에서 **Sign In with Apple** 체크 → Continue > Register
2. **Keys** > ＋ > 이름 `Duckeep Sign in with Apple` > **Sign In with Apple** 체크 > Configure에서 위 App ID 선택 > Register
   - `.p8` 파일을 **한 번만** 내려받을 수 있다. 안전한 곳에 보관한다(채팅에 붙여 넣지 않는다)
   - **Key ID**(10자)와 계정 오른쪽 위의 **Team ID**(10자)를 적어 둔다
   - 이 키는 회원 탈퇴 때 Apple 로그인 연결을 끊는 데 쓴다(심사 규정: 탈퇴하면 Apple 토큰도 해지)
3. [App Store Connect](https://appstoreconnect.apple.com) > 앱 > ＋ > 신규 앱
   - 플랫폼 iOS, 이름 `덕킵`(다른 앱이 쓰고 있으면 `덕킵 - 덕질 일정`처럼), 기본 언어 한국어, 번들 ID `com.duckeep.app`, SKU `duckeep`
4. 무료 앱이면 계약·세금·은행 정보는 지금 넣지 않아도 된다(유료·인앱 결제를 할 때만 필요).

빌드 서명 인증서와 프로비저닝 프로파일은 직접 만들지 않는다. EAS Build가 Apple 계정으로 로그인해 자동으로 만든다.

## 2. Google Play Console

### 가입
1. 덕킵용으로 쓸 Google 계정으로 [play.google.com/console](https://play.google.com/console)에 들어간다.
2. 계정 유형 **개인(Personal)** 선택.
3. 결제 프로필 연결: 본명·주소. 본명과 나라가 Google Play에 표시된다.
4. 연락처: Google이 연락할 이메일·전화(비공개, 일회용 번호로 인증)와 **개발자 이메일**(공개 — 덕킵 지원용 주소).
5. 25달러 결제.
6. **신원 확인**: 정부 발급 신분증을 올린다(받는 종류는 Play Console 화면에 나온다). 며칠 걸릴 수 있다.
7. **기기 인증**: Play Console 홈의 "Android 기기 액세스 확인" > QR 코드를 안드로이드 폰으로 찍어 Play Console 앱에서 마친다. 루팅하지 않은 실제 폰이어야 한다.

### 덕킵 앱 설정
1. Play Console > **앱 만들기**: 이름 `덕킵`, 기본 언어 한국어, 앱, 무료.
2. 패키지 이름은 첫 업로드 때 정해진다: `com.duckeep.app`(`app.json`의 `android.package`).
3. 대시보드의 "앱 설정" 항목을 채운다: 개인정보처리방침 URL(`https://www.duckeep.com/privacy`), 앱 액세스(로그인이 필요한 기능 → 심사용 시험 방법 안내), 광고 여부, 콘텐츠 등급 설문, 타겟층(만 14세 이상), 데이터 보안 양식.
4. **테스트 > 비공개 테스트**에 트랙을 만들고 테스터 Gmail 목록을 넣는다. 첫 빌드를 올린 날부터 14일을 센다. 12명 이상이 14일 내내 참여 상태여야 한다. 테스터가 거의 앱을 열지 않으면 신청이 거절됐다는 사례가 있어서, 12명보다 넉넉히(15~20명) 모으는 게 안전하다.
5. 14일이 지나면 **프로덕션 액세스 신청**(테스트에 대한 질문에 답한다).

## 3. Expo(EAS) 계정

1. [expo.dev](https://expo.dev)에서 무료 계정을 만든다.
2. 맥에서 `npx eas-cli login` → `cd apps/mobile && npx eas-cli init`(프로젝트 ID가 `app.json`에 들어간다). 이 단계부터는 같이 진행한다.

## 계정이 준비되면 알려 줄 것

- Apple: Team ID, Key ID (둘 다 비밀 아님). `.p8` 파일은 `apps/web/.env.local`에 넣는 방법을 따로 안내한다.
- Google: 계정 승인·기기 인증이 끝났는지, 비공개 테스트 인원을 몇 명 모았는지.
