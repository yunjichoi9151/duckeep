-- AI 호출마다 쓴 토큰과 추정 비용. 운영자가 적어 둔 Console 잔액에서 빼서, 남은 크레딧을 관리자 대시보드에 보여 준다.
-- (일반 API 키로는 Anthropic 잔액을 읽을 수 없어서 직접 계산한다. 같은 조직의 다른 사용은 안 잡히는 추정치다)
create table public.ai_usage (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('poster', 'goods')),
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cost_usd numeric(12, 6) not null default 0
);
comment on table public.ai_usage is 'AI 호출마다 쓴 토큰과 추정 비용(USD). 관리자 대시보드의 남은 크레딧 추정용. 서버(관리 키)만 읽고 쓴다';
create index ai_usage_created_idx on public.ai_usage (created_at);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;
select cron.schedule('delete-old-ai-usage', '25 4 * * *', $$delete from public.ai_usage where created_at < now() - interval '400 days'$$);

alter table public.ai_status
  add column credit_usd numeric(10, 2),
  add column credit_at timestamptz;
comment on column public.ai_status.credit_usd is '운영자가 적은 Anthropic Console 잔액(USD). credit_at 이후 ai_usage 비용을 빼서 남은 크레딧을 추정한다';

-- 이 시각 이후 비용 합. 행이 많아도 한 번에 더한다(목록 조회는 1000행에서 잘리므로)
create function public.ai_spent_since(since timestamptz)
returns numeric
language sql
stable
set search_path = ''
as $$ select coalesce(sum(cost_usd), 0) from public.ai_usage where created_at >= since $$;
comment on function public.ai_spent_since(timestamptz) is '이 시각 이후 AI 추정 비용 합(USD). 서버(관리 키)만 부른다';
revoke execute on function public.ai_spent_since(timestamptz) from public, anon, authenticated;
