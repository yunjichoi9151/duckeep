# Duckeep

스레드·인스타에서 소개한 덕질템·굿즈·장소·정보 링크를 게시물별로 모아 보는 큐레이션 링크 사이트.

## 구조

```
apps/web          Next.js 웹 — duckeep.com, 관리자(/admin)
packages/shared   웹·서버 공통 타입과 규칙
supabase/         DB 마이그레이션
```

디자인은 개인 디자인 시스템 [옷본(Otbon)](https://www.npmjs.com/package/@otbon/react)을 쓴다. 브랜드 값은 `apps/web/otbon.config.json`.

## 주소

| 주소 | 화면 |
|---|---|
| `/` | 홈(프로필 링크): 프로필·검색·시리즈·최신 게시물·지금 갈 수 있는 곳 |
| `/pick/1`, `/note/짧은이름` | 게시물(시리즈 줄임말 + 번호 또는 짧은 이름) |
| `/pick` | 시리즈 전체 게시물 |
| `/search?q=` | 검색(제목·태그·태그 다른 표기·아이템). 번호(3, #003, 덕질템 3)를 넣으면 그 게시물로 바로 |
| `/tag/하이큐` | 태그 모아보기 |
| `/saved` | 찜한 게시물(방문자 브라우저에만 저장) |
| `/map` | 장소 지도와 지역·주제별 저장 목록 |
| `/contact` | 문의하기(운영자 연락처를 드러내지 않는 고객센터) |
| `/admin` | 관리: 게시물(예약 공개·카드뉴스 여러 장)·장소·저장 목록·프로필·시리즈·문의·링크 점검·통계, 홈의 할 일 (운영자만) |

## 처음 실행 (macOS)

```bash
corepack enable          # pnpm 사용 준비 (Node.js에 포함)
pnpm install
cp apps/web/.env.example apps/web/.env.local   # 값 채우기: docs/setup.md
pnpm dev:web             # http://localhost:3000, 관리자 http://localhost:3000/admin
```

## 브랜드 바꾸기

1. `apps/web/otbon.config.json`의 값을 고친다(브랜드 색, 회색 온도, 모서리, 밀도).
2. `pnpm --filter @duckeep/web otbon:build`. 토큰과 `apps/web/DESIGN.md`가 다시 만들어진다(`dev`·`build` 전에도 자동으로 돈다).
