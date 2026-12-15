-- 일정 종류를 크게 묶는다: 행사(event)·발매(release)·예약 판매(preorder)·기타(other).
-- 생일카페·팝업·콜라보카페·전시·공연은 행사로 합친다. 예전 값은 enum에 남지만(지우려면 타입을 새로 만들어야 함) 화면에서는 고를 수 없다.
alter type public.schedule_kind add value if not exists 'event' before 'release';
