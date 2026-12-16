-- 특전을 단계별(조건 → 받는 것)로. 기존 perk 글은 '특전 참고'(중복 수령 불가, 소진 시 종료 등)로 옮겨 쓴다
alter table public.schedules rename column perk to perk_note;
alter table public.schedules rename constraint schedules_perk_len to schedules_perk_note_len;
comment on column public.schedules.perk_note is '특전 참고(중복 수령 불가, 소진 시 종료 등)';
alter table public.schedules
  add column perks jsonb not null default '[]'::jsonb
  constraint schedules_perks_array check (jsonb_typeof(perks) = 'array' and jsonb_array_length(perks) <= 10);
comment on column public.schedules.perks is '특전 단계: [{"condition": "MD 5만 원 이상", "reward": "랜덤 북마크 1종"}]';
