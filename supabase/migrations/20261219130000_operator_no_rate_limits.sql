-- 운영자 계정(profiles.is_operator)은 하루 개수 제한·현장 소식 10분 제한을 받지 않는다.
-- 사진 경로 확인, 가려진 글 다시 공개 금지 같은 안전 규칙은 그대로 둔다.
create or replace function private.is_operator_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.is_operator from public.profiles p where p.id = (select auth.uid())), false);
$$;
revoke all on function private.is_operator_member() from public, anon, authenticated;

create or replace function private.guard_member_schedule()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or (select public.is_admin()) or pg_trigger_depth() > 1 then
    return new;
  end if;
  if cardinality(new.image_paths) > 10 then
    raise exception '사진은 10장까지 올릴 수 있어요';
  end if;
  if exists (select 1 from unnest(new.image_paths) p where p not like ('members/' || new.author_id::text || '/%')) then
    raise exception '사진 경로가 올바르지 않아요';
  end if;
  if tg_op = 'INSERT' then
    if not private.is_operator_member() and (select count(*) from public.schedules s
        where s.author_id = new.author_id and s.created_at > now() - interval '1 day') >= 30 then
      raise exception '일정은 하루에 30개까지 올릴 수 있어요';
    end if;
    new.moderated_at := null;
    new.post_id := null;
  else
    if new.moderated_at is distinct from old.moderated_at or new.author_id is distinct from old.author_id then
      raise exception '바꿀 수 없는 칸이에요';
    end if;
    if old.moderated_at is not null and new.status = 'published' then
      raise exception '가려진 일정은 다시 공개할 수 없어요';
    end if;
    new.post_id := old.post_id;
  end if;
  return new;
end;
$$;

create or replace function private.guard_member_brag()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or (select public.is_admin()) or pg_trigger_depth() > 1 then
    return new;
  end if;
  if exists (select 1 from unnest(new.photo_paths) p where p not like (new.author_id::text || '/%')) then
    raise exception '사진 경로가 올바르지 않아요';
  end if;
  if tg_op = 'INSERT' then
    if not private.is_operator_member() and (select count(*) from public.brags b where b.author_id = new.author_id and b.created_at > now() - interval '1 day') >= 30 then
      raise exception '자랑글은 하루에 30개까지 올릴 수 있어요';
    end if;
    new.moderated_at := null;
  else
    if new.moderated_at is distinct from old.moderated_at or new.author_id is distinct from old.author_id then
      raise exception '바꿀 수 없는 칸이에요';
    end if;
    if old.moderated_at is not null and new.status = 'published' then
      raise exception '가려진 글은 다시 공개할 수 없어요';
    end if;
  end if;
  return new;
end;
$$;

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
  if not private.is_operator_member() then
    if (select count(*) from public.schedule_notes n where n.author_id = new.author_id and n.created_at > now() - interval '1 day') >= 30 then
      raise exception '실시간 소식·후기는 하루에 30개까지 남길 수 있어요';
    end if;
    if new.kind = 'live' and exists (
      select 1 from public.schedule_notes n
      where n.author_id = new.author_id and n.schedule_id = new.schedule_id and n.kind = 'live' and n.created_at > now() - interval '10 minutes'
    ) then
      raise exception '실시간 소식은 10분에 한 번 남길 수 있어요';
    end if;
  end if;
  new.moderated_at := null;
  return new;
end;
$$;

create or replace function private.hide_after_reports()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_operator_member() and (select count(*) from public.reports r where r.reporter_id = new.reporter_id and r.created_at > now() - interval '1 day') >= 10 then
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
