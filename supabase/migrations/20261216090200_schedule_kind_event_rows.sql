-- 예전 세부 종류를 행사로 옮긴다(enum 값 추가와 같은 트랜잭션에서는 새 값을 쓸 수 없어 따로 둔다)
update public.schedules
set kind = 'event'
where kind in ('birthday_cafe', 'popup', 'collab_cafe', 'exhibition', 'concert');
alter table public.schedules alter column kind set default 'event';
