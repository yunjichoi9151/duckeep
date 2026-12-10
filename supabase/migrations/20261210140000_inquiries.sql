-- 방문자 문의(고객센터). 운영자 이메일을 드러내지 않고 사이트 안에서 받는다.
-- 방문자는 넣기만 하고(읽기 불가), 운영자만 읽고 처리한다.

create table public.inquiries (
  id bigint generated always as identity primary key,
  kind text not null default 'other' check (kind in ('fix', 'remove', 'suggest', 'other')),
  message text not null check (char_length(message) between 5 and 2000),
  reply_to text check (reply_to is null or char_length(reply_to) <= 100),
  page_path text check (page_path is null or (char_length(page_path) <= 200 and page_path like '/%')),
  status text not null default 'new' check (status in ('new', 'done')),
  created_at timestamptz not null default now()
);
comment on table public.inquiries is '방문자 문의. reply_to(답장 받을 연락처)는 선택. 1년 지나면 자동 삭제';
create index inquiries_created_at_idx on public.inquiries (created_at desc);

alter table public.inquiries enable row level security;

-- 방문자는 정해진 칸만 넣을 수 있다(status·id·created_at은 기본값으로)
grant insert (kind, message, reply_to, page_path) on public.inquiries to anon, authenticated;
grant select, update, delete on public.inquiries to authenticated;

create policy "누구나 문의를 보낸다" on public.inquiries for insert to anon, authenticated with check (status = 'new');
create policy "운영자만 문의를 본다" on public.inquiries for select to authenticated using ((select public.is_admin()));
create policy "운영자만 문의를 처리한다" on public.inquiries for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "운영자만 문의를 지운다" on public.inquiries for delete to authenticated using ((select public.is_admin()));

-- 도배 막기: 10분 동안 문의가 30개를 넘으면 더 받지 않는다
create or replace function private.limit_inquiries()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.inquiries where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'too many inquiries' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke execute on function private.limit_inquiries() from public;

create trigger inquiries_rate_limit before insert on public.inquiries
  for each row execute function private.limit_inquiries();

-- 1년 지난 문의는 매일 지운다(/privacy와 짝)
select cron.schedule(
  'delete-old-inquiries',
  '5 19 * * *',
  $$delete from public.inquiries where created_at < now() - interval '1 year'$$
);
