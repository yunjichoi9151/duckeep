# 옷본 피드백

덕킵에서 옷본(`@otbon/react`)을 쓰다가 옷본 쪽 문제로 보이는 것을 적는다. 덕킵 작업 중에는 옷본 저장소를 고치지 않고, 덕킵 안에서 덮어쓴 뒤 여기에 남긴다. 옷본에 반영할지는 옷본 작업에서 정한다.

| 날짜 | 컴포넌트 | 문제 | 덕킵에서 한 일 | 옷본 반영 |
| --- | --- | --- | --- | --- |
| 2026-12-11 | Tag | 넓힌 누르는 영역이 지우기(X) 버튼 클릭을 가로챈다 | `globals.css`에서 X 버튼을 위로 올림 → 0.4.0으로 올리며 지움 | 0.4.0에서 고침 |
| 2026-12-11 | Card(plain) | 제목이 메타 글자와 굵기가 같아 구분이 약하다 | `globals.css`에서 목록 카드 제목을 굵게 → 0.4.0으로 올리며 지우고 `CardTitle isStrong`으로 | 0.4.0에서 `CardTitle isStrong` 추가(글 카드 제목 semibold). 옷본 기본값은 상품 카드 기준이라 그대로 |
| 2026-12-12 | Switch | 설명(description)이 없어도 설명 줄(2행)이 남아, 라벨이 위 줄 가운데에 서서 스위치보다 약 4px 높다 | `globals.css`에서 설명이 없을 때 한 줄 격자로(`grid-template-areas: "label track"`) | |
| 2026-12-13 | TextField | `onSubmit`(Enter)가 Enter의 기본 동작(폼 제출)을 막지 않고 이벤트도 받지 않아 막을 방법이 없다. react-aria가 키 이벤트를 위로 올려 보내지 않아 감싼 요소의 `onKeyDown`도 불리지 않는다. 한글 입력 조합 중 Enter도 구분하지 않는다 | 태그 입력·쿠팡 상품 찾기에서 감싼 요소의 `onKeyDownCapture`로 Enter를 막고 직접 처리 | |
| 2026-12-15 | (없음) 달력 | 일정을 달력(월 보기)으로 보여 줄 컴포넌트가 없다. DatePicker의 달력은 고르기 전용이라 날짜마다 일정 점·개수를 표시할 수 없다 | 일정 페이지는 목록(이번 주·다가오는·지난)으로만 보여 줌 | |
| 2026-12-16 | Button | 카카오·스레드 로그인처럼 각 회사가 색·로고를 정해 둔 소셜 로그인 버튼 변형이 없다 | 로그인 화면에서 `<button>`을 직접 그리고 옷본 토큰(높이·모서리·포커스 링)만 씀. 앱(RN)도 같아서 `apps/mobile/src/components/social-button.tsx`로 직접 그림 | |
| 2026-12-16 | Dialog | `onConfirm`에서 입력 확인 실패로 창을 열어 둔 채 멈추려면 오류를 던지는 수밖에 없다(신고 창에서 이유를 안 고른 경우) | 오류를 던지고 알림(toast)으로 안내 | |
| 2026-12-16 | Dialog | 본문(children)에 입력칸 여러 개를 넣으면 칸 사이를 띄워 주지 않아 라벨이 위 칸에 붙는다(신고 창) | 덕킵에서 본문을 감싸는 칸(세로 간격 lg)을 둠 | |
| 2026-12-17 | Button | 지도·사진 위에 띄우는 버튼(그림자) 모양이 없다 | 지도 화면에서 primary 버튼에 그림자만 덧붙임(`place-map.module.css` `.saveOnMap`) | |
| 2026-12-17 | Tabs | 고정 폭(fixed) 탭의 선택 밑줄이 좌우 padding만큼 안쪽에서 끝나, 아래 회색 선과 길이가 어긋나 보인다 | `globals.css`에서 밑줄을 탭 칸 끝까지(left·right 0) | |
| 2026-12-17 | Menu | 기본 크기(줄 48px·16px·둥글기 20px)가 작은 버튼(머리글 올리기, 지도 위 저장)에서 여는 메뉴로는 크다. 작은 크기 선택지가 없다 | `globals.css`에서 메뉴 변수(줄 40px·14px·둥글기 14px 등)를 한 단계 줄임 | |
| 2026-12-16 | TabBar (RN) | 가운데 "만들기(＋)" 버튼처럼 화면 전환 대신 행동을 하는 강조 칸이 없다. 모든 칸이 같은 아이콘+글자 탭이다 | `apps/mobile/src/app/(tabs)/_layout.tsx`에서 옷본 `t.tabBar` 토큰으로 탭바를 직접 그리고 가운데에 accentStrong ＋ 버튼을 둠 | |
| 2026-12-16 | Badge (RN) | 노란 강조(오리 부리색 같은 보조 브랜드 색) tone이 없어, 시안의 노란 "진행 중" 배지는 `accent`(초록)로 바꿈 | `tone="accent"` 사용 | |
| 2026-12-16 | SideNav | 묶음 제목에 아이콘을 둘 수 없고, 항목 오른쪽 개수 배지(새 문의 2 등)와 하위 메뉴 안내선(들여쓰기 세로선)이 없어 상위 묶음과 하위 메뉴가 잘 구분되지 않는다 | 관리 메뉴를 `components/admin/admin-nav.tsx`에서 직접 그림 | |
| 2026-12-16 | ListItem | 관리 화면처럼 촘촘한 화면용 작은 크기가 없다(제목 16·설명 14) | 관리 화면 본문에서 `--ob-list-item-*-type-*` 변수로 14·13으로 덮어씀(`components/admin/admin-shell.module.css`) | |

## 0.4.0으로 올리며 옷본 것으로 바꾼 것 (2026-12-12)

- 버튼 모양 링크: 덕킵이 직접 그리던 `ButtonLink`를 지우고 옷본 `Button`의 `href`·`isExternal`을 쓴다.
- 공개 예약 날짜·시간: 기기 기본 입력칸 대신 옷본 `DatePicker`·`TimePicker`. 표기는 `I18nProvider`(ko-KR)로 한국어에 고정한다.
- `RouterProvider`는 옷본에서 가져온다.
- 화면 가장자리 여백이 16 → 20으로 넓어졌다(옷본 0.3.0 기본값).
| 2026-12-18 | FileUpload | 사진(image) 칸의 순서를 바꿀 수 없다(끌어서 놓기·키보드 모두). 첫 사진을 대표로 쓰는 화면에서 대표를 바꾸려면 지우고 다시 올려야 한다. "대표" 같은 첫 칸 표시도 없다 | `components/form/photo-field.tsx`에서 옷본 FileUpload와 같은 class로 사진 칸을 직접 그림. 마우스 끌기, 터치는 길게 누른 뒤 끌기, 화살표 키로 옮기기, 첫 칸 "대표" 표시 | |

## Tag·SegmentedControl 색 (2026-12-18)
- 현상: Tag 기본 바탕이 회색, 고른 Tag가 검정(진한 중립색), SegmentedControl 바탕도 회색이다. 덕킵 홈의 직접 만든 칩(연한 브랜드색 바탕, 고르면 진한 브랜드색)과 화면마다 달라 보였다. 회색 바탕은 '못 누름'처럼 읽힌다는 피드백도 있었다.
- 덕킵 대응: globals.css에서 `--ob-tag-color-bg`·`--ob-tag-color-bg-selected`·`--ob-tag-color-fg-selected`와 `--ob-segmented-control-color-track`·`--ob-segmented-control-color-fg-selected`를 브랜드색 계열로 덮어씀.
- 옷본 검토거리: 선택 가능한 Tag의 기본 선택색을 브랜드(accent)로 둘지, 테마 토큰 하나로 바꿀 수 있게 할지.

## IconButton 크기·배경 덮어쓰기 (2026-12-20)
- 현상: IconButton에 className으로 준 배경·크기(background, width/height)가 옷본 기본 스타일에 밀려 적용되지 않는다.
- 덕킵 대응: 프로필 단계 카드의 작은 ? 단추를 `.levelCard .levelHelp`처럼 선택자를 두 단계로 올려 덮어씀(20px 흰 원).
- 옷본 검토거리: 더 작은 크기(xs)나, className이 기본 스타일을 이기는 구조.

## DatePicker·TimePicker 폰에서 입력이 불편함

- DatePicker: 연·월·일 칸을 누르면 숫자 자판이 뜨고, 달력은 오른쪽 작은 아이콘을 눌러야만 열렸다. 비어 있을 때 "연도. 월. 일."이 그대로 보여 어색하다.
  - 덕킵: globals.css에서 달력 열기 버튼을 칸 전체로 넓혀 어디를 눌러도 달력이 열리게 하고, 빈 칸에는 "날짜 고르기"를 보여 준다. 좁은 칸에서 날짜가 아이콘에 닿아 칸 사이 여백을 줄이고 끝의 점을 뺐다.
  - 제안: 폰(터치)에서는 칸 누르기 = 달력 열기를 기본으로, 빈 칸 안내 글을 받는 placeholder 속성.
- TimePicker: 오전/오후·시·분 칸을 하나씩 눌러 바꾸는 방식이라 폰에서 번거롭다.
  - 덕킵: components/form/time-select.tsx(시 목록 "오전 10시" 24개 + 분 목록 10분 간격, Select 두 개)로 바꿨다.
  - 제안: 목록에서 고르는 방식(시·분 선택 또는 시간 목록)을 TimePicker의 모양 중 하나로.

## 폰에서 팝업·메뉴 글자가 작음

- 메뉴 항목 14px, 툴팁 12px, 입력 도움말 13px, 작은 버튼 13px 등 기본값이 컴퓨터 기준이라, 폰의 바텀시트(계정 메뉴)·선택 목록에서 작게 보인다.
- 덕킵: globals.css에서 좁은 화면(599px 이하)일 때만 해당 토큰을 한 단계씩 키웠다(메뉴 항목 17px, 달력 날짜 16px 등).
- 제안: 크기 토큰에 화면 크기(모바일) 값을 따로 두기. iOS 바텀시트 항목은 17px가 기본이다.

## 바텀시트 메뉴 항목이 붙어 보임

- 좁은 화면에서 Menu가 BottomSheet로 열릴 때 항목 높이(약 40px)와 간격이 좁아 손가락으로 잘못 누르기 쉽다.
- 덕킵: globals.css에서 `.ob-Menu-sheetMenu .ob-Menu-item` 높이 56px, 아이콘 22px·글자와 14px 간격. 계정 메뉴에 아이콘을 붙이고 로그아웃은 구분선 아래 묶음으로.
- 제안: 시트 안 메뉴 항목은 터치 기준(48~56px) 높이를 기본으로.

## Avatar 사진이 투명한 채로 남음

- Avatar는 이미지가 캐시에서 곧바로 뜨면 ref에서 "loaded"로 바꾸지만, 그 뒤 `useEffect(() => setState(src ? "loading" : "error"), [src])`가 첫 렌더 뒤에 다시 "loading"으로 되돌린다. onLoad는 이미 지나가 사진이 opacity 0으로 남는다(앱을 껐다 켜면 머리글 사진이 빔).
- 덕킵: globals.css에서 `.ob-Avatar-image { opacity: 1 }`로 덮었다.
- 제안: 첫 렌더에는 상태를 되돌리지 않게(이전 src와 비교해 바뀐 때만 loading으로).
