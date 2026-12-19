-- 화면(브라우저)에서 난 오류를 자동으로 모은다. 같은 오류·같은 날은 한 줄로 묶고 횟수만 늘린다.
-- 누가 겪었는지는 남기지 않는다(기기 종류·화면 주소·오류 내용만). 90일 뒤 지운다.
create table public.client_errors (
  id bigint generated always as identity primary key,
  day date not null default (now() at time zone 'Asia/Seoul')::date,
  fingerprint text not null check (char_length(fingerprint) <= 64),
  message text not null check (char_length(message) <= 500),
  stack text check (char_length(stack) <= 2000),
  page text check (char_length(page) <= 200),
  device text check (char_length(device) <= 300),
  count integer not null default 1,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  unique (fingerprint, day)
);
alter table public.client_errors enable row level security;
revoke all on public.client_errors from anon, authenticated;
grant select, delete on public.client_errors to authenticated;
create policy "운영자만 본다" on public.client_errors for select to authenticated using ((select public.is_admin()));
create policy "운영자만 지운다" on public.client_errors for delete to authenticated using ((select public.is_admin()));

-- 기록은 이 함수로만 넣는다(아무나 부를 수 있어서 길이·하루 개수를 막는다)
create or replace function public.log_client_error(p_fingerprint text, p_message text, p_stack text, p_page text, p_device text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Seoul')::date;
begin
  if p_fingerprint is null or p_message is null or char_length(p_fingerprint) > 64 then
    return;
  end if;
  -- 하루에 서로 다른 오류 300가지까지만(넘치면 조용히 버린다)
  if (select count(*) from public.client_errors where day = today) >= 300
     and not exists (select 1 from public.client_errors where day = today and fingerprint = p_fingerprint) then
    return;
  end if;
  insert into public.client_errors (fingerprint, message, stack, page, device)
  values (p_fingerprint, left(p_message, 500), left(p_stack, 2000), left(p_page, 200), left(p_device, 300))
  on conflict (fingerprint, day) do update
    set count = least(public.client_errors.count + 1, 100000),
        last_at = now(),
        page = excluded.page,
        device = excluded.device;
end;
$$;
comment on function public.log_client_error(text, text, text, text, text) is '화면 오류 기록. 같은 오류는 하루 한 줄로 묶어 횟수만 늘린다';
revoke execute on function public.log_client_error(text, text, text, text, text) from public;
grant execute on function public.log_client_error(text, text, text, text, text) to anon, authenticated;

select cron.schedule('delete-old-client-errors', '45 3 * * *', $$delete from public.client_errors where last_at < now() - interval '90 days'$$);
