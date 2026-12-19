-- 발매와 예약 판매를 '판매'(release) 하나로 합친다. enum 값 preorder는 남겨 두고 쓰지 않는다.
update public.schedules set kind = 'release' where kind = 'preorder';
