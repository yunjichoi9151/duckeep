---
version: alpha
name: "duckeep 디자인 시스템 (옷본 기반)"
description: "웹·앱 공용 디자인 시스템. 중립 베이스에 브랜드 색 하나를 얹는다."
colors:
  bg-canvas: "#ffffff"
  bg-surface: "#ffffff"
  bg-surface-raised: "#ffffff"
  bg-subtle: "#f6f7f7"
  bg-inverse: "#303233"
  bg-overlay: "#00000080"
  bg-success: "#00863a"
  bg-success-subtle: "#effaf2"
  bg-warning: "#b44600"
  bg-warning-subtle: "#fff4ec"
  bg-danger: "#c71f2a"
  bg-danger-subtle: "#fff2f0"
  bg-info: "#0066de"
  bg-info-subtle: "#eff8ff"
  bg-accent-strong: "#0c721b"
  bg-selected: "#eceded"
  bg-thumb: "#ffffff"
  bg-shimmer: "#ffffff"
  bg-accent: "#4caf50"
  bg-accent-hover: "#248c2d"
  bg-accent-pressed: "#0c721b"
  bg-accent-subtle: "#f0faf0"
  bg-accent-subtle-pressed: "#e1f4e1"
  fg-default: "#303233"
  fg-secondary: "#56585b"
  fg-tertiary: "#6b6d70"
  fg-disabled: "#a4a6a9"
  fg-inverse: "#ffffff"
  fg-success: "#006d29"
  fg-on-success: "#ffffff"
  fg-warning: "#943600"
  fg-on-warning: "#ffffff"
  fg-danger: "#a7051a"
  fg-on-danger: "#ffffff"
  fg-info: "#0050bb"
  fg-on-info: "#ffffff"
  fg-on-accent-strong: "#ffffff"
  fg-accent: "#0c721b"
  fg-accent-subtle: "#0c721b"
  fg-on-accent: "#ffffff"
  border-default: "#dadbdc"
  border-subtle: "#eceded"
  border-strong: "#898b8e"
  border-success: "#00863a"
  border-warning: "#b44600"
  border-danger: "#c71f2a"
  border-info: "#0066de"
  border-focus: "#2e86ff"
  border-accent: "#248c2d"
  state-hover: "#0000000d"
  state-pressed: "#0000001a"
typography:
  display-lg:
    fontFamily: Pretendard
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-1px"
  display-md:
    fontFamily: Pretendard
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.8px"
  title-lg:
    fontFamily: Pretendard
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.5px"
  title-md:
    fontFamily: Pretendard
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.375
    letterSpacing: "-0.3px"
  title-sm:
    fontFamily: Pretendard
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.375
    letterSpacing: "-0.2px"
  title-xs:
    fontFamily: Pretendard
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.375
    letterSpacing: "-0.2px"
  body-lg:
    fontFamily: Pretendard
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.375
    letterSpacing: "-0.2px"
  body-md:
    fontFamily: Pretendard
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.375
    letterSpacing: "-0.2px"
  body-sm:
    fontFamily: Pretendard
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.375
    letterSpacing: "-0.2px"
  body-xs:
    fontFamily: Pretendard
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.375
    letterSpacing: "-0.1px"
  body-reading:
    fontFamily: Pretendard
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0px"
  label-2xl:
    fontFamily: Pretendard
    fontSize: "17px"
    fontWeight: 500
    lineHeight: 1.375
    letterSpacing: "-0.2px"
  label-xl:
    fontFamily: Pretendard
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.375
    letterSpacing: "-0.2px"
  label-lg:
    fontFamily: Pretendard
    fontSize: "15px"
    fontWeight: 500
    lineHeight: 1.375
    letterSpacing: "-0.2px"
  label-md:
    fontFamily: Pretendard
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.375
    letterSpacing: "-0.2px"
  label-sm:
    fontFamily: Pretendard
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.375
    letterSpacing: "0px"
  caption:
    fontFamily: Pretendard
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.375
    letterSpacing: "0px"
rounded:
  control: "10px"
  control-lg: "14px"
  control-xl: "16px"
  thumbnail: "8px"
  card: "16px"
  sheet: "20px"
  sheet-bottom: "24px"
  full: "9999px"
spacing:
  2xs: "2px"
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
  3xl: "48px"
motion:
  fast:
    duration: "100ms"
    timingFunction: "cubic-bezier(0.2, 0, 0, 1)"
  normal:
    duration: "200ms"
    timingFunction: "cubic-bezier(0.2, 0, 0, 1)"
  slow:
    duration: "300ms"
    timingFunction: "cubic-bezier(0.2, 0, 0, 1)"
components:
  button-primary:
    backgroundColor: "{colors.bg-accent}"
    textColor: "{colors.fg-on-accent}"
    typography: "{typography.label-md}"
    rounded: "{rounded.control}"
    height: "40px"
    padding: "0 16px"
  button-primary-pressed:
    backgroundColor: "{colors.bg-accent-pressed}"
  button-secondary:
    backgroundColor: "{colors.bg-accent-subtle}"
    textColor: "{colors.fg-accent-subtle}"
    typography: "{typography.label-md}"
    rounded: "{rounded.control}"
    height: "40px"
    padding: "0 16px"
  button-neutral:
    backgroundColor: "{colors.bg-subtle}"
    textColor: "{colors.fg-default}"
    typography: "{typography.label-md}"
    rounded: "{rounded.control}"
    height: "40px"
    padding: "0 16px"
  button-outline:
    backgroundColor: "{colors.bg-surface}"
    textColor: "{colors.fg-default}"
    typography: "{typography.label-md}"
    rounded: "{rounded.control}"
    height: "40px"
    padding: "0 16px"
  button-ghost:
    backgroundColor: transparent
    textColor: "{colors.fg-default}"
    typography: "{typography.label-md}"
    rounded: "{rounded.control}"
    height: "40px"
    padding: "0 16px"
  button-danger:
    backgroundColor: "{colors.bg-danger}"
    textColor: "{colors.fg-on-danger}"
    typography: "{typography.label-md}"
    rounded: "{rounded.control}"
    height: "40px"
    padding: "0 16px"
  button-lg:
    height: "48px"
    rounded: "{rounded.control-lg}"
    typography: "{typography.label-xl}"
  button-xl:
    height: "56px"
    rounded: "{rounded.control-xl}"
    typography: "{typography.label-2xl}"
  input:
    backgroundColor: "{colors.bg-surface}"
    textColor: "{colors.fg-default}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.control-lg}"
    height: "48px"
    padding: "0 16px"
  input-search:
    backgroundColor: "{colors.bg-subtle}"
    rounded: "{rounded.control-lg}"
  card:
    backgroundColor: "{colors.bg-surface}"
    rounded: "{rounded.card}"
    padding: "16px"
  badge:
    backgroundColor: "{colors.bg-subtle}"
    textColor: "{colors.fg-secondary}"
    typography: "{typography.label-sm}"
    rounded: "4px"
    height: "20px"
    padding: "0 6px"
  badge-count:
    backgroundColor: "{colors.bg-danger}"
    textColor: "{colors.fg-on-danger}"
    rounded: "{rounded.full}"
    height: "20px"
  tag:
    backgroundColor: "{colors.bg-subtle}"
    textColor: "{colors.fg-secondary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    height: "32px"
    padding: "0 12px"
  tag-selected:
    backgroundColor: "{colors.bg-inverse}"
    textColor: "{colors.fg-inverse}"
  list-item:
    typography: "{typography.body-lg}"
    height: "56px"
    padding: "12px 20px"
  toast:
    backgroundColor: "{colors.bg-inverse}"
    textColor: "{colors.fg-inverse}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.control-lg}"
    padding: "12px 16px"
  dialog:
    backgroundColor: "{colors.bg-surface-raised}"
    rounded: "{rounded.sheet}"
    padding: "24px"
    width: "320px"
  bottom-sheet:
    backgroundColor: "{colors.bg-surface-raised}"
    rounded: "{rounded.sheet-bottom}"
    padding: "0 20px"
  menu:
    backgroundColor: "{colors.bg-surface-raised}"
    rounded: "20px"
    padding: "8px 0"
  menu-item:
    typography: "{typography.body-lg}"
    height: "48px"
    padding: "0 20px"
  top-bar:
    backgroundColor: "{colors.bg-surface}"
    textColor: "{colors.fg-default}"
    typography: "{typography.title-md}"
    height: "56px"
  tab-bar:
    backgroundColor: "{colors.bg-surface}"
    textColor: "{colors.fg-tertiary}"
    typography: "{typography.label-sm}"
    height: "56px"
  tab-bar-selected:
    textColor: "{colors.fg-default}"
  tabs:
    textColor: "{colors.fg-tertiary}"
    typography: "{typography.title-sm}"
    height: "48px"
  tabs-selected:
    textColor: "{colors.fg-default}"
  tooltip:
    backgroundColor: "{colors.bg-inverse}"
    textColor: "{colors.fg-inverse}"
    typography: "{typography.label-sm}"
    rounded: "8px"
---

# duckeep 디자인 시스템 (옷본 기반)

## Overview

옷본은 브랜드 값만 바꿔 여러 서비스에 입히는 디자인 시스템이다. 바탕은 무채색에 가까운 중립 회색(neutral)이고, 브랜드 색(#4caf50)은 주요 버튼·선택 표시처럼 꼭 필요한 곳에만 쓴다.
분위기는 **깔끔하고 친근하며 정보가 잘 읽히는 화면**: 테두리보다 면, 큰 글자보다 또렷한 위계, 장식보다 여백.

- 글꼴은 Pretendard 하나. 화면 글자는 줄 높이 1.375, 길게 읽는 글만 1.6.
- 모서리는 높이에 비례해 커진다(작은 컨트롤 10px, 큰 버튼 14px, 카드 16px).
- 선택·강조 상태는 브랜드 색보다 **진한 글자색**(중립)으로 먼저 표현한다. 브랜드 색은 행동(버튼)에 아낀다.
- 라이트·다크 모두 지원한다. 다크 값은 아래 표에 함께 적었다.

## Colors

색은 역할 이름으로만 쓴다(원시 색 `blue.500` 같은 이름을 화면 코드에 쓰지 않는다).

### 바탕 (bg)

| 이름 | 라이트 | 다크 | 쓰는 곳 |
| --- | --- | --- | --- |
| `bg-canvas` | #ffffff | #1e1f20 | 페이지 바닥 |
| `bg-surface` | #ffffff | #303233 | 카드·시트 |
| `bg-surface-raised` | #ffffff | #444547 | 떠 있는 면 |
| `bg-subtle` | #f6f7f7 | #444547 | 구분 띠, 보조 버튼 |
| `bg-inverse` | #303233 | #f6f7f7 |  |
| `bg-overlay` | #00000080 | #000000a3 | 모달 뒤 딤 |
| `bg-success` | #00863a | #00863a |  |
| `bg-success-subtle` | #effaf2 | #00290b |  |
| `bg-warning` | #b44600 | #b44600 |  |
| `bg-warning-subtle` | #fff4ec | #3d0c00 |  |
| `bg-danger` | #c71f2a | #c71f2a |  |
| `bg-danger-subtle` | #fff2f0 | #420105 |  |
| `bg-info` | #0066de | #0066de |  |
| `bg-info-subtle` | #eff8ff | #001c4b |  |
| `bg-accent-strong` | #0c721b | #74c575 | 작은 컨트롤(체크박스·스위치·탭 표시줄)의 브랜드 색. 바탕 대비 3:1 이상이 보장되는 단계 |
| `bg-selected` | #eceded | #56585b | 고른 항목의 연한 면(사이드 내비 등). 진한 선택은 bg.inverse |
| `bg-thumb` | #ffffff | #56585b | 연한 면(bg.subtle) 위에 떠 있는 손잡이(SegmentedControl·Slider). 다크에서는 바탕보다 밝게 |
| `bg-shimmer` | #ffffff | #56585b | Skeleton 위를 지나가는 밝은 띠. 바탕(bg.subtle)보다 밝다 |
| `bg-accent` | #4caf50 | #4caf50 | 브랜드 색 배경 (주요 버튼 등). 입력한 브랜드 색 그대로 |
| `bg-accent-hover` | #248c2d | #248c2d |  |
| `bg-accent-pressed` | #0c721b | #0c721b |  |
| `bg-accent-subtle` | #f0faf0 | #002803 |  |
| `bg-accent-subtle-pressed` | #e1f4e1 | #03400a |  |

### 글자 (fg)

| 이름 | 라이트 | 다크 | 쓰는 곳 |
| --- | --- | --- | --- |
| `fg-default` | #303233 | #f6f7f7 |  |
| `fg-secondary` | #56585b | #dadbdc |  |
| `fg-tertiary` | #6b6d70 | #c1c2c4 |  |
| `fg-disabled` | #a4a6a9 | #6b6d70 |  |
| `fg-inverse` | #ffffff | #303233 |  |
| `fg-success` | #006d29 | #91d5a3 |  |
| `fg-on-success` | #ffffff | #ffffff |  |
| `fg-warning` | #943600 | #fdad80 |  |
| `fg-on-warning` | #ffffff | #ffffff |  |
| `fg-danger` | #a7051a | #ffc7c0 |  |
| `fg-on-danger` | #ffffff | #ffffff |  |
| `fg-info` | #0050bb | #94c4ff |  |
| `fg-on-info` | #ffffff | #ffffff |  |
| `fg-on-accent-strong` | #ffffff | #1e1f20 | bg.accent-strong 위의 표시(체크 표시, 스위치 손잡이) |
| `fg-accent` | #0c721b | #74c575 | 바탕 위 브랜드 색 글자·링크 |
| `fg-accent-subtle` | #0c721b | #74c575 |  |
| `fg-on-accent` | #ffffff | #ffffff | 브랜드 색 배경 위 글자 |

### 테두리·상태 층

| 이름 | 라이트 | 다크 | 쓰는 곳 |
| --- | --- | --- | --- |
| `border-default` | #dadbdc | #56585b |  |
| `border-subtle` | #eceded | #444547 |  |
| `border-strong` | #898b8e | #a4a6a9 | 입력창 테두리 등 눈에 띄어야 하는 경계 |
| `border-success` | #00863a | #1aa557 |  |
| `border-warning` | #b44600 | #dc6100 |  |
| `border-danger` | #c71f2a | #eb4848 |  |
| `border-info` | #0066de | #2e86ff |  |
| `border-focus` | #2e86ff | #60a6ff | 키보드 포커스 링. 브랜드와 관계없이 늘 파랑(ADR-0008 보충). 모든 바탕 위 3:1 이상 |
| `border-accent` | #248c2d | #4caf50 |  |
| `state-hover` | #0000000d | #ffffff0f | 마우스를 올렸을 때(포인터 기기만) |
| `state-pressed` | #0000001a | #ffffff1f | 누르는 동안 |

- 글자는 바탕 대비 4.5:1, 테두리·아이콘은 3:1 이상(빌드에서 검사한다). 브랜드 버튼 글자는 사람이 읽기 쉬운 쪽(흰색/진한 색)을 자동으로 고른다.
- hover·누름은 색을 바꾸지 않고 반투명 **상태 층**(`state-hover`, `state-pressed`)을 위에 겹친다. 브랜드 색 버튼만 진한 단계 색으로 바꾼다.
- 키보드 포커스 링은 브랜드와 관계없이 늘 파랑(`border-focus`) 2px.

## Typography

| 이름 | 크기 / 줄 높이 | 굵기 | 쓰는 곳 |
| --- | --- | --- | --- |
| `display-lg` | 40px / 52px | 700 | 데스크톱 페이지 큰 제목(소개·랜딩) |
| `display-md` | 32px / 42px | 700 | 데스크톱 페이지 제목 |
| `title-lg` | 22px / 29px | 700 | 화면 큰 제목(TopBar large) |
| `title-md` | 18px / 25px | 700 | TopBar·Dialog·BottomSheet 제목 |
| `title-sm` | 16px / 22px | 700 | 묶음 제목, 카드 제목, Tabs |
| `title-xs` | 14px / 19px | 700 | 작은 굵은 글자(작은 탭). |
| `body-lg` | 16px / 22px | 400 | 목록 제목, 입력 글자, 강조 본문 |
| `body-md` | 15px / 21px | 400 | 기본 본문, 확인 창 설명 |
| `body-sm` | 14px / 19px | 400 | 목록 설명, 보조 본문 |
| `body-xs` | 13px / 18px | 400 | 메타 정보(날짜·위치), 목록 설명 |
| `body-reading` | 16px / 26px | 400 | 길게 읽는 본문(글 상세, 약관) |
| `label-2xl` | 17px / 23px | 500 | 큰 버튼 글자. |
| `label-xl` | 16px / 22px | 500 | 가장 큰 버튼(하단 고정) |
| `label-lg` | 15px / 21px | 500 | 큰 버튼 |
| `label-md` | 14px / 19px | 500 | 버튼, 칩, 입력 라벨 |
| `label-sm` | 12px / 17px | 500 |  |
| `caption` | 12px / 17px | 400 | 작은 메타, 배지 |

- 제목은 700, 버튼 글자는 600, 본문은 400. 800 이상은 쓰지 않는다.
- 20px 이상 제목만 자간을 좁힌다. 작은 글자를 넓히지 않는다.
- 가장 작은 글자는 12px(캡션·탭 라벨). 11px 이하는 쓰지 않는다.
- 데스크톱에서도 글자 단계는 같다. 페이지 큰 제목에만 `display-*`를 쓴다.

## Layout

- 간격 단계: `2xs` 2px, `xs` 4px, `sm` 8px, `md` 12px, `lg` 16px, `xl` 24px, `2xl` 32px, `3xl` 48px. 이 값 밖의 간격을 만들지 않는다.
- 화면 좌우 여백: 모바일 20px, 태블릿 24px, 데스크톱 32px. 내용 최대 너비 1200px(넓게 1280px, 폼·글 640px).
- 열: 모바일 4, 태블릿 8, 데스크톱 12. 카드 그리드는 데스크톱 4열이 기본.
- 누르는 영역은 최소 44px×44px. 보이는 크기가 작으면 누르는 영역만 넓힌다.
- 목록 한 줄은 최소 56px, 위아래 12px·좌우 20px. 줄 사이에 구분선을 넣지 않는 것이 기본(여백으로 나눈다).

## Elevation & Depth

| 단계 | 값 (라이트) | 쓰는 곳 |
| --- | --- | --- |
| `elevation-1` | `0px 0px 0px 1px #0000000f, 0px 1px 4px 0px #00000014` | 가장자리 1px 고리 + 아래로 옅은 그림자. 위쪽 가장자리도 보이게 둘레 고리를 둔다 |
| `elevation-2` | `0px 0px 0px 1px #0000000f, 0px 4px 12px 0px #0000001f` |  |
| `elevation-3` | `0px 12px 32px 0px #00000029` |  |

- 그림자는 떠 있는 것(메뉴·시트·Toast·확인 창)에만. 카드는 기본으로 그림자도 테두리도 없이 이미지만 둥글게 둔다.
- 다크 모드에서는 그림자 대신 한 단계 밝은 면(`bg-surface-raised`)과 옅은 테두리로 띄운다.

## Shapes

| 이름 | 값 | 쓰는 곳 |
| --- | --- | --- |
| `control` | 10px | 40px 이하 버튼·입력·아이콘 버튼 |
| `control-lg` | 14px | 48px 버튼·입력, Toast |
| `control-xl` | 16px | 56px 하단 고정 버튼 |
| `thumbnail` | 8px | 상품·글 이미지 |
| `card` | 16px | 면으로 된 카드·덩어리 |
| `sheet` | 20px | 확인 창 |
| `sheet-bottom` | 24px | 아래에서 올라오는 시트의 위 모서리 |
| `full` | 완전히 둥글게 | 칩(Tag), 아바타, 숫자 배지 |

## Motion & Micro-interaction

- 빠름 100ms(hover·누름·색), 보통 200ms(표시줄·Toast), 느림 300ms(시트·확인 창 등장). 사라질 때는 나타날 때보다 짧게.
- 움직임 줄이기 설정이면 이동·확대 없이 투명도만 바꾼다.
- 처리 중 표시(Spinner·Skeleton)는 300ms 지나서야 보인다. 금방 끝나는 일에 깜빡이지 않게.

## Voice & Content Strategy

- 말투는 '~해요'체. 버튼은 짧은 동사("저장", "다음", "삭제"), "~하기"를 붙이지 않는다.
- 확인 창 제목은 질문("글을 삭제할까요?"), 본문은 무엇이 일어나는지("삭제한 글은 되돌릴 수 없어요").
- 오류는 무엇이 잘못됐는지와 어떻게 하면 되는지를 함께("이미 쓰는 닉네임이에요").
- 빈 화면: 제목은 상황("아직 찜한 굿즈가 없어요"), 설명은 다음 행동("마음에 드는 굿즈에 ♡를 눌러 보세요").
- 사용자가 한 일로(능동형) 쓴다: "주문을 취소했어요"(O), "주문이 취소되었어요"(X). 안 되는 것보다 할 수 있는 것을 먼저: "본인 인증을 하면 송금할 수 있어요".
- 명사를 늘어놓지 않고 쉬운 말로: "본인 인증 진행 필요"(X) → "본인 인증을 해 주세요". 기재·수령·불가 대신 쓰기·받기·할 수 없어요.
- 완료 알림은 과거형으로 짧게("저장했어요"), 결과가 화면에 바로 보이면 알리지 않는다.
- 숫자: 금액 `129,000원`, 날짜 올해면 `12월 10일`, 시간 `오후 2:14`, 최근 일 `방금`·`5분 전`·`어제`.

## Components

이름·props는 웹(`@otbon/react`)·앱(`@otbon/react-native`)이 같다.

- **Button**: 변형 primary(브랜드 면) · secondary(브랜드 연한 면) · neutral(회색 면, 확인 창의 '취소') · outline · ghost · danger. 크기 sm 32 · md 40 · lg 48 · xl 56(하단 고정). 한 화면에 primary는 하나.
- **TextField**: 라벨은 입력창 위(14 medium), 도움말·오류는 아래(13). 포커스는 안쪽 2px 파랑, 오류는 빨강 테두리 + 아이콘 + 문구. 검색창은 테두리 없는 회색 면.
- **Checkbox·Radio·Switch**: 줄 전체를 누를 수 있다. Switch는 바로 반영되는 설정에만, 줄은 목록 한 줄과 같은 크기.
- **Tag**: 필터·카테고리 칩. 고르면 진한 면(`bg-inverse`) + 흰 글자. 모바일에서는 한 줄 가로 스크롤.
- **Card**: 기본은 상자 없이 이미지(모서리 8px) + 글자. 면·테두리·그림자 변형은 필요한 곳에만.
- **ListItem**: 시작(아이콘 24·아바타·썸네일) + 제목/설명 + 끝(값·배지·꺾쇠). 누름 면은 줄 끝까지.
- **Toast**: 화면 아래 가운데, 진한 면, 한 번에 하나. 행동은 하나("실행 취소").
- **Dialog**: 너비 320px, 제목 질문 + 설명 + 버튼 둘(취소 neutral, 확인 primary 또는 danger). 위험한 확인은 처음 포커스가 취소.
- **BottomSheet**: 앱과 좁은 화면의 선택지·짧은 작업. 손잡이·제목·내용·하단 고정 버튼. 끌어서 닫는다.
- **Menu**: 행동 목록. 넓은 화면은 버튼 아래 팝오버, 좁은 화면·앱은 BottomSheet. 위험한 항목은 맨 아래 빨간 글자.
- **TopBar·TabBar·Tabs**: 제목은 가운데 18 굵게. TabBar 선택은 진한 글자 + 채운 아이콘. Tabs는 모든 탭을 굵게 두고 색과 2px 표시줄로 선택을 가른다.

## Do's and Don'ts

- **Do** 색·간격·모서리·글자는 위 이름(토큰)으로만 쓴다. 웹은 CSS 변수 `--ob-*`, 앱은 `@otbon/tokens/native`.
- **Do** 정보 덩어리는 테두리보다 여백과 면으로 나눈다.
- **Do** 아이콘만 있는 버튼에는 이름(`accessibilityLabel`)을 준다.
- **Don't** 브랜드 색을 큰 바탕·긴 글자·선택 상태 전부에 쓰지 않는다.
- **Don't** 버튼에 그림자나 그라데이션을 넣지 않는다.
- **Don't** 위 단계에 없는 글자 크기·간격·모서리(예: 13.5px, 18px 간격, 모서리 6)를 새로 만들지 않는다.
- **Don't** placeholder를 라벨 대신 쓰지 않는다.
- **Don't** 한 화면에 primary 버튼을 둘 이상 두지 않는다.
