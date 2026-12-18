-- 포스터로 채우기(AI) 사용 기록. 회원당 하루 횟수 제한용. 서버(관리 키)만 읽고 쓴다. 7일 뒤 지운다.
create table public.ai_poster_reads (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
comment on table public.ai_poster_reads is '포스터로 채우기(AI) 사용 기록. 회원당 하루 횟수 제한용. 서버(관리 키)만 읽고 쓴다. 7일 뒤 지운다';
create index ai_poster_reads_user_idx on public.ai_poster_reads (user_id, created_at desc);
alter table public.ai_poster_reads enable row level security;
revoke all on public.ai_poster_reads from anon, authenticated;
select cron.schedule('delete-old-ai-poster-reads', '20 4 * * *', $$delete from public.ai_poster_reads where created_at < now() - interval '7 days'$$);
