-- 회원 일정 하루 한도 10 → 30. 도배만 막고 평소에는 걸리지 않을 만큼 둔다
create or replace function private.guard_member_schedule()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- 운영자, 서버 작업(로그인 사용자 없음), 신고 3건으로 가리는 트리거(hide_after_reports)가 바꾸는 것은 그대로 둔다
  if (select auth.uid()) is null or (select public.is_admin()) or pg_trigger_depth() > 1 then
    return new;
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
