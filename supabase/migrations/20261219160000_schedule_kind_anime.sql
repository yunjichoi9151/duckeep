-- 애니 일정: 극장판 개봉(anime_movie)과 TV·OTT 방영(anime_tv). 화면에서는 둘 다 "애니"로 고르고 극장판/TV·OTT를 한 번 더 고른다.
alter type public.schedule_kind add value if not exists 'anime_movie';
alter type public.schedule_kind add value if not exists 'anime_tv';
