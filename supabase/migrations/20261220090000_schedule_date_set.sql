-- 날짜 미정(월·연도만)이던 일정의 날짜가 정해지면 기록해 두고, 알림(task=fresh, 5분마다)이 그 일정을 저장한 회원에게 알린 뒤 지운다.
create table public.schedule_date_set (
  schedule_id bigint primary key references public.schedules(id) on delete cascade,
  set_at timestamptz not null default now()
);
comment on table public.schedule_date_set is '날짜 미정이던 일정의 날짜가 정해진 기록. 알림(task=fresh)이 저장한 회원에게 알린 뒤 지운다';
alter table public.schedule_date_set enable row level security;

create or replace function private.queue_schedule_date_set()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if old.month_only and not new.month_only and new.status = 'published' and new.moderated_at is null then
    insert into public.schedule_date_set (schedule_id) values (new.id)
      on conflict (schedule_id) do update set set_at = now();
  end if;
  return new;
end;
$$;

create trigger schedules_queue_date_set
  after update of month_only on public.schedules
  for each row execute function private.queue_schedule_date_set();
