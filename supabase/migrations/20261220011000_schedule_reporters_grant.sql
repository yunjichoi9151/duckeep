-- 로그인한 역할에 표 권한을 준다(새 표는 자동으로 주지 않는다). 누가 볼 수 있는지는 RLS가 관리자만으로 막는다. anon에는 주지 않는다
grant select, insert, update, delete on public.schedule_reporters to authenticated;
