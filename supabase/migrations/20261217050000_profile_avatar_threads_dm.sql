-- 1) 프로필 사진: 회원이 자기 폴더(avatars/회원 id/)에 정사각형으로 줄여 올린다. 누구나 보고, 운영자는 지울 수 있다.
-- 2) 스레드 인증 요청(threads_claims)은 그대로 쓰고 방법만 바꾼다: 소개글 대신 덕킵 스레드 계정으로 코드를 DM 보낸다.
alter table public.profiles
  add column avatar_path text check (avatar_path is null or (char_length(avatar_path) <= 200 and avatar_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]+$'));
comment on column public.profiles.avatar_path is '프로필 사진(avatars 버킷 안 경로). 회원 자기 폴더만';
grant select (avatar_path) on public.profiles to anon, authenticated;
grant update (avatar_path) on public.profiles to authenticated;

create or replace function private.guard_profile_ban()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select public.is_admin()) then
    return new;
  end if;
  if new.banned_at is distinct from old.banned_at then
    raise exception '정지 상태는 운영자만 바꿀 수 있어요';
  end if;
  if new.threads_handle is not null and new.threads_handle is distinct from old.threads_handle then
    raise exception '스레드 인증은 운영자가 확인한 뒤에 붙어요';
  end if;
  if new.threads_verified_at is distinct from old.threads_verified_at and new.threads_handle is not null then
    raise exception '스레드 인증은 운영자가 확인한 뒤에 붙어요';
  end if;
  if new.avatar_path is distinct from old.avatar_path and new.avatar_path is not null
     and new.avatar_path not like (new.id::text || '/%') then
    raise exception '프로필 사진 경로가 올바르지 않아요';
  end if;
  return new;
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 1048576, array['image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "회원은 자기 폴더에 프로필 사진을 올린다" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_member())
  );
create policy "회원은 자기 프로필 사진을 지운다" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
create policy "회원은 자기 프로필 사진 목록을 본다" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));

comment on table public.threads_claims is '스레드 아이디 인증 요청. 회원이 덕킵 스레드 계정으로 code를 DM 보내고, 운영자가 DM을 확인해 붙인다. requested_at이 있으면 확인을 기다리는 중';
