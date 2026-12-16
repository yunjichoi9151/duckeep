-- 일정 특전: 구매·입장 특전 같은 안내. 일정 화면에 따로 한 줄로 보여 준다
alter table public.schedules
  add column perk text not null default ''
  constraint schedules_perk_len check (char_length(perk) <= 300);
comment on column public.schedules.perk is '특전 안내(구매·입장 특전 등)';
