-- 회원 일정에도 사진(포스터·공식 이미지)을 붙인다. media 버킷의 members/회원 id/ 폴더에만 올리고 지울 수 있다.
-- 회원 일정의 image_paths는 자기 폴더 사진만, 10장까지(운영자는 20장).
create policy "회원은 자기 폴더에 일정 사진을 올린다" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = 'members'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and (select private.is_active_member())
  );
create policy "회원은 자기 일정 사진을 지운다" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = 'members' and (storage.foldername(name))[2] = (select auth.uid())::text);
create policy "회원은 자기 일정 사진 목록을 본다" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = 'members' and (storage.foldername(name))[2] = (select auth.uid())::text);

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
    if (select count(*) from public.schedules s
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
