-- 시리즈 이름: 개인적인 이름 대신 누구나 알아듣는 "덕질템"으로. 주소(/pick)는 그대로 둔다
update public.series set name = '덕질템', number_format = '덕질템 #{n}' where slug = 'pick';
