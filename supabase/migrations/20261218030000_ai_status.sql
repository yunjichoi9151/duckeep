-- AI(Anthropic API) 상태. 키가 틀렸거나 크레딧·한도가 다 됐다는 응답을 받으면 잠시 AI 기능을 멈추고 관리자 화면에 알린다.
-- 한 줄짜리 표. 서버(관리 키)만 읽고 쓴다.
create table public.ai_status (
  id boolean primary key default true check (id),
  paused_until timestamptz,
  reason text check (reason in ('key', 'credit', 'limit')),
  failed_at timestamptz
);
comment on table public.ai_status is 'AI 기능 상태(한 줄). 키 오류·크레딧 부족·한도 초과를 받으면 잠시 멈춘다. 서버(관리 키)만 읽고 쓴다';
alter table public.ai_status enable row level security;
revoke all on public.ai_status from anon, authenticated;
insert into public.ai_status (id) values (true);
