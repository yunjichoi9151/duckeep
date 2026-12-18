-- 일정 화면의 현장 소식·다녀온 후기.
--   live: 지금 현장 상태(줄 김·한산·품절 있음·특전 소진·문 닫음) + 한 줄(100자). 사진 없음. 같은 일정에 10분에 한 번.
--   review: 다녀온 후기 글(500자) + 사진 4장까지(brags 버킷의 자기 폴더). 글이나 사진 중 하나는 있어야 한다.
-- 신고 3명이면 가려진다(reports.target_kind = 'note'). 고치기는 없고 지우기만 있다.
create table public.schedule_notes (
  id bigint generated always as identity primary key,
  schedule_id bigint not null references public.schedules (id) on delete cascade,
  author_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('live', 'review')),
  state text check (state is null or state in ('crowded', 'quiet', 'sold_out', 'perk_out', 'closed')),
  body text not null default '' check (char_length(body) <= 500),
  photo_paths text[] not null default '{}' check (cardinality(photo_paths) <= 4),
  moderated_at timestamptz,
  created_at timestamptz not null default now(),
  constraint schedule_notes_live_shape check (kind = 'review' or (char_length(body) <= 100 and cardinality(photo_paths) = 0 and (state is not null or char_length(body) > 0))),
  constraint schedule_notes_review_shape check (kind = 'live' or (state is null and (char_length(body) > 0 or cardinality(photo_paths) > 0)))
);
comment on table public.schedule_notes is '일정의 현장 소식(live)과 다녀온 후기(review). 회원이 올리고, 신고 3명이면 가려진다';
create index schedule_notes_schedule_idx on public.schedule_notes (schedule_id, created_at desc) where moderated_at is null;
create index schedule_notes_author_idx on public.schedule_notes (author_id);

create or replace function private.guard_schedule_note()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select public.is_admin()) then
    return new;
  end if;
  if exists (select 1 from unnest(new.photo_paths) p where p not like (new.author_id::text || '/%')) then
    raise exception '사진 경로가 올바르지 않아요';
  end if;
  if not exists (select 1 from public.schedules s where s.id = new.schedule_id and s.status = 'published' and s.moderated_at is null) then
    raise exception '공개된 일정에만 남길 수 있어요';
  end if;
  if (select count(*) from public.schedule_notes n where n.author_id = new.author_id and n.created_at > now() - interval '1 day') >= 30 then
    raise exception '현장 소식·후기는 하루에 30개까지 남길 수 있어요';
  end if;
  if new.kind = 'live' and exists (
    select 1 from public.schedule_notes n
    where n.author_id = new.author_id and n.schedule_id = new.schedule_id and n.kind = 'live' and n.created_at > now() - interval '10 minutes'
  ) then
    raise exception '현장 소식은 10분에 한 번 남길 수 있어요';
  end if;
  new.moderated_at := null;
  return new;
end;
$$;
create trigger schedule_notes_guard before insert on public.schedule_notes
  for each row execute function private.guard_schedule_note();

alter table public.schedule_notes enable row level security;
revoke all on public.schedule_notes from anon, authenticated;
grant select on public.schedule_notes to anon, authenticated;
grant insert (schedule_id, author_id, kind, state, body, photo_paths), delete on public.schedule_notes to authenticated;

create policy "가려지지 않은 소식·후기는 누구나 본다" on public.schedule_notes for select to anon, authenticated
  using (moderated_at is null);
create policy "자기 소식·후기와 운영자는 다 본다" on public.schedule_notes for select to authenticated
  using (author_id = (select auth.uid()) or (select public.is_admin()));
create policy "회원이 소식·후기를 남긴다" on public.schedule_notes for insert to authenticated
  with check (author_id = (select auth.uid()) and (select private.is_active_member()));
create policy "자기 소식·후기를 지운다(운영자는 다)" on public.schedule_notes for delete to authenticated
  using (author_id = (select auth.uid()) or (select public.is_admin()));
-- 신고로 가리기(moderated_at)는 신고 함수(security definer)만 한다

alter table public.reports drop constraint if exists reports_target_kind_check;
alter table public.reports add constraint reports_target_kind_check check (target_kind in ('schedule', 'brag', 'note'));

create or replace function private.hide_after_reports()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.reports r where r.reporter_id = new.reporter_id and r.created_at > now() - interval '1 day') >= 10 then
    raise exception '신고는 하루에 10번까지 할 수 있어요';
  end if;
  if (select count(distinct r.reporter_id) from public.reports r
      where r.target_kind = new.target_kind and r.target_id = new.target_id and r.resolved_at is null) >= 3 then
    if new.target_kind = 'schedule' then
      update public.schedules set status = 'hidden', moderated_at = now() where id = new.target_id and status = 'published';
    elsif new.target_kind = 'brag' then
      update public.brags set status = 'hidden', moderated_at = now() where id = new.target_id and status = 'published';
    elsif new.target_kind = 'note' then
      update public.schedule_notes set moderated_at = now() where id = new.target_id and moderated_at is null;
    end if;
  end if;
  return new;
end;
$$;
