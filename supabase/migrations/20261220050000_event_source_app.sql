-- 홈 화면에 추가한 덕킵(앱)으로 연 방문·클릭은 유입 경로를 'app'으로 남긴다(앱으로 쓰는 사람이 얼마나 되는지)
alter type public.event_source add value if not exists 'app';
