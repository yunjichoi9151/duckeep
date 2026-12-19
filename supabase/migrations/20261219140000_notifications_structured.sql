-- 알림함 구조화: 알림 종류(kind)와 일정 줄(lines)을 따로 저장한다.
-- 그동안은 제목·본문 글자만 남겨서 알림함이 글자에서 시각·배지를 다시 뽑았다. 이제 줄마다 일정 번호·시각·배지·받은 이유를 담아
-- 종류별 탭, "왜 받았는지", 내려간 일정 표시를 할 수 있게 한다. 기기 알림 글자(title·body)는 그대로 둔다.
-- lines 한 줄: {"id": 일정 번호, "time": "14:00"|null, "badge": "오픈"|null, "title": 제목, "saved": true|false, "works": ["작품"]}
alter table public.notifications
  add column kind text not null default 'other'
    constraint notifications_kind_check check (kind in ('briefing', 'soon', 'fresh', 'operator', 'other')),
  add column lines jsonb not null default '[]'::jsonb
    constraint notifications_lines_array check (jsonb_typeof(lines) = 'array');

-- 지금 있는 알림의 종류를 제목으로 채운다(줄 정보는 예전 알림이라 비워 둔다. 알림함이 본문 글자로 그린다)
update public.notifications set kind = case
  when title like '오늘의 덕질 일정%' then 'briefing'
  when title like '10분 뒤%' then 'soon'
  when title like '%새 일정%' then 'fresh'
  when title like '새 문의%' or title like '새 신고%' then 'operator'
  else 'other'
end;

create index if not exists notifications_user_kind_idx on public.notifications (user_id, kind, created_at desc);
