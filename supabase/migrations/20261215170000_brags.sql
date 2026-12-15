-- 2단계: 굿즈 자랑글. 회원이 사진(4장까지)과 짧은 글을 올린다.
-- 사진은 브라우저에서 줄이고 다시 저장해 위치 정보(EXIF)를 지운 뒤 brags 버킷의 자기 폴더(회원 id/)에만 올린다.

create table public.brags (
  id bigint generated always as identity primary key,
  author_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  body text not null default '' check (char_length(body) <= 500),
  photo_paths text[] not null check (cardinality(photo_paths) between 1 and 4),
  link_url text check (link_url is null or (char_length(link_url) <= 500 and link_url ~ '^https://')),
  status public.post_status not null default 'published',
  moderated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.brags is '굿즈 자랑글(회원). 사진 1~4장, 글 500자, 링크 1개. 신고 3명이면 moderated_at이 찍히고 가려진다';
create index brags_author_idx on public.brags (author_id);
create index brags_created_idx on public.brags (created_at desc) where status = 'published' and moderated_at is null;
create trigger brags_set_updated_at before update on public.brags for each row execute function private.set_updated_at();

create table public.brag_tags (
  brag_id bigint not null references public.brags (id) on delete cascade,
  tag_id bigint not null references public.tags (id) on delete cascade,
  primary key (brag_id, tag_id)
);
create index brag_tags_tag_idx on public.brag_tags (tag_id);

-- 하루 30개, 사진 경로는 자기 폴더만, 가림 표시는 운영자·신고만 바꾼다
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
    if (select count(*) from public.brags b where b.author_id = new.author_id and b.created_at > now() - interval '1 day') >= 30 then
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
create trigger brags_guard_member before insert or update on public.brags
  for each row execute function private.guard_member_brag();

alter table public.brags enable row level security;
alter table public.brag_tags enable row level security;
revoke all on public.brags from anon, authenticated;
revoke all on public.brag_tags from anon, authenticated;
grant select on public.brags to anon, authenticated;
grant insert (body, photo_paths, link_url, status, author_id), update (body, photo_paths, link_url, status, moderated_at), delete on public.brags to authenticated;
grant select on public.brag_tags to anon, authenticated;
grant insert, delete on public.brag_tags to authenticated;

create policy "공개 자랑글은 누구나 본다" on public.brags for select to anon, authenticated
  using (status = 'published' and moderated_at is null);
create policy "자기 자랑글·운영자는 다 본다" on public.brags for select to authenticated
  using (author_id = (select auth.uid()) or (select public.is_admin()));
create policy "회원이 자랑글을 올린다" on public.brags for insert to authenticated
  with check (author_id = (select auth.uid()) and (select private.is_active_member()));
create policy "자기 자랑글을 고친다(운영자는 다)" on public.brags for update to authenticated
  using (author_id = (select auth.uid()) or (select public.is_admin()))
  with check ((author_id = (select auth.uid()) and (select private.is_active_member())) or (select public.is_admin()));
create policy "자기 자랑글을 지운다(운영자는 다)" on public.brags for delete to authenticated
  using (author_id = (select auth.uid()) or (select public.is_admin()));

create policy "자랑글 태그는 누구나 본다" on public.brag_tags for select to anon, authenticated using (true);
create policy "자기 자랑글에 태그를 단다" on public.brag_tags for insert to authenticated
  with check (exists (select 1 from public.brags b where b.id = brag_id and b.author_id = (select auth.uid())));
create policy "자기 자랑글 태그를 뗀다" on public.brag_tags for delete to authenticated
  using (exists (select 1 from public.brags b where b.id = brag_id and (b.author_id = (select auth.uid()) or (select public.is_admin()))));

-- 신고 3명이면 자랑글도 가린다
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
    end if;
  end if;
  return new;
end;
$$;

-- 사진 버킷: 누구나 보고, 회원은 자기 폴더에만 올리고 지운다. 3MB, jpeg·webp만(브라우저에서 줄여 올린다)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('brags', 'brags', true, 3145728, array['image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "회원은 자기 폴더에 자랑 사진을 올린다" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'brags'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_member())
  );
create policy "회원은 자기 자랑 사진을 지운다" on storage.objects for delete to authenticated
  using (bucket_id = 'brags' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
-- 지우려면 자기 파일을 볼 수 있어야 한다(Storage 규칙)
create policy "회원은 자기 자랑 사진 목록을 본다" on storage.objects for select to authenticated
  using (bucket_id = 'brags' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
