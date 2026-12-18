-- 굿즈 자랑 "찾아보기"에서 메루카링·번개장터 버튼을 누른 기록. 메루카링 등과 이야기할 때 근거로 쓸 숫자다.
-- 다른 기록과 같이 사람을 알아보는 값은 남기지 않는다. query에는 그때 검색한 단어(작품·굿즈 이름)를 남긴다.
alter type public.event_kind add value if not exists 'market';
alter table public.events
  add column brag_id bigint references public.brags (id) on delete set null,
  add column market text check (market is null or market in ('mercaring', 'bunjang'));
comment on column public.events.market is '굿즈 자랑 찾아보기에서 누른 곳(mercaring·bunjang). query에는 그때 검색한 단어';
create index if not exists events_brag_id_idx on public.events (brag_id);
