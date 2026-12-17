-- 장소는 저장하면 바로 보인다(게시물·일정에 쓰이지 않아도 지도에 나온다).
-- 상설이 아닌 장소의 기간 표시와 끝난 곳 숨기기는 화면(지도)에서 연결된 공개 일정으로 정한다.
drop policy "공개 게시물·일정에 쓰인 장소만 보인다" on public.places;
create policy "장소는 모두 보인다" on public.places for select to anon, authenticated using (true);
