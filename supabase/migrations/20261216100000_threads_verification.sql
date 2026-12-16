-- 스레드 아이디 인증(선택). 메타 API를 쓸 수 없어(비즈니스 인증 필요) 소개글 코드 + 운영자 확인으로 한다.
-- 1) 회원이 아이디를 넣으면 서버가 코드(DK-XXXX)를 만든다 → 2) 회원이 스레드 소개글에 코드를 잠깐 넣고 확인 요청
-- 3) 운영자가 관리 화면에서 그 프로필을 열어 코드를 보고 승인 → profiles.threads_handle에 공개로 표시된다(배지 + 프로필 링크)

alter table public.profiles
  add column threads_handle text check (threads_handle is null or threads_handle ~ '^[a-z0-9._]{1,30}$'),
  add column threads_verified_at timestamptz;
create unique index profiles_threads_handle_key on public.profiles (threads_handle) where threads_handle is not null;
comment on column public.profiles.threads_handle is '운영자가 확인한 스레드 아이디(공개). 회원은 지울 수만 있다';

-- 인증 표시는 운영자만 붙인다(회원은 지우기만). 정지(banned_at)도 운영자만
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
  return new;
end;
$$;

grant select (threads_handle, threads_verified_at) on public.profiles to anon, authenticated;
grant update (threads_handle, threads_verified_at) on public.profiles to authenticated;

-- 인증 요청: 회원마다 하나. 코드는 서버가 만든다
create table public.threads_claims (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  handle text not null check (handle ~ '^[a-z0-9._]{1,30}$'),
  code text not null check (code ~ '^DK-[A-Z0-9]{4,8}$'),
  requested_at timestamptz,
  rejected_at timestamptz,
  created_at timestamptz not null default now()
);
comment on table public.threads_claims is '스레드 아이디 인증 요청. requested_at이 있으면 운영자 확인을 기다리는 중';
create index threads_claims_requested_idx on public.threads_claims (requested_at) where requested_at is not null;

alter table public.threads_claims enable row level security;
revoke all on public.threads_claims from anon, authenticated;
grant select, insert, update, delete on public.threads_claims to authenticated;
create policy "자기 요청·운영자는 다 본다" on public.threads_claims for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "회원이 인증을 요청한다" on public.threads_claims for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_active_member()));
create policy "자기 요청을 고친다(운영자는 다)" on public.threads_claims for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()))
  with check ((user_id = (select auth.uid()) and (select private.is_active_member())) or (select public.is_admin()));
create policy "자기 요청을 지운다(운영자는 다)" on public.threads_claims for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
