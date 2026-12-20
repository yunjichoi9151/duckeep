"use client";

// 국내 장소용 네이버 지도(Web Dynamic Map, NAVER Maps JavaScript API v3).
// 키(NEXT_PUBLIC_NAVER_MAP_KEY_ID)는 네이버 클라우드 콘솔에서 이 사이트 주소에만 쓰도록 등록한 공개용 값이다.
import { useEffect, useRef, useState } from "react";
import styles from "./place-map.module.css";

/** 지도 핀 하나. 같은 건물(좌표가 같은 곳)의 장소들은 핀 하나로 묶는다 */
export type MapPin = { key: string; ids: number[]; lat: number; lng: number; title: string };

const KEY_ID = process.env.NEXT_PUBLIC_NAVER_MAP_KEY_ID ?? "";
export const hasNaverMap = KEY_ID !== "";

// 쓰는 부분만 적은 최소 타입
type LatLng = object;
type NaverMap = {
  setCenter(p: LatLng): void;
  setZoom(z: number, animate?: boolean): void;
  getZoom(): number;
  fitBounds(b: object, margin?: object): void;
  panTo(p: LatLng): void;
  /** 옮기기와 확대를 한 번에(따로 부르면 움직이는 도중에 멈춰 엉뚱한 곳을 비춘다) */
  morph(p: LatLng, zoom?: number, options?: object): void;
};
type Marker = { setMap(m: NaverMap | null): void; setZIndex(z: number): void; setIcon(icon: object): void };
type NaverNS = {
  maps: {
    Map: new (el: HTMLElement, opts: object) => NaverMap;
    LatLng: new (lat: number, lng: number) => LatLng;
    LatLngBounds: new (sw: LatLng, ne: LatLng) => object;
    Marker: new (opts: object) => Marker;
    Point: new (x: number, y: number) => object;
    ZoomControlStyle: { SMALL: number };
    Position: { TOP_RIGHT: number };
    Event: { addListener(target: object, name: string, fn: () => void): unknown };
  };
};

let loader: Promise<NaverNS> | null = null;
function loadNaver(): Promise<NaverNS> {
  const w = window as unknown as { naver?: NaverNS };
  if (w.naver?.maps) return Promise.resolve(w.naver);
  loader ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(KEY_ID)}`;
    script.async = true;
    script.onload = () => (w.naver?.maps ? resolve(w.naver) : reject(new Error("naver maps missing")));
    script.onerror = () => reject(new Error("naver maps load failed"));
    document.head.appendChild(script);
  });
  return loader;
}

function pinIcon(naver: NaverNS, selected: boolean, count: number) {
  // 여러 곳을 묶은 핀은 가운데에 곳 수를 적는다(핀은 45도 돌아가 있어서 글자는 되돌린다)
  const badge = count > 1 ? `<span class="${styles.naverPinCount}">${count}</span>` : "";
  return {
    content: `<span class="${styles.naverPin} ${selected ? styles.naverPinSelected : ""}" aria-hidden="true">${badge}</span>`,
    anchor: new naver.maps.Point(14, 28),
  };
}

type Props = {
  pins: MapPin[];
  /** 고른 장소들(그 장소가 든 핀을 강조) */
  selected: number[];
  /** 목록에 마우스를 올린 장소(핀만 강조, 지도는 안 움직인다) */
  hovered?: number | null;
  /** 목록에서 장소를 누를 때마다 바뀌는 값. 바뀌면 고른 장소의 핀으로 지도를 옮긴다(같은 곳을 다시 눌러도) */
  focusKey?: number;
  /** 핀을 누르면 그 핀에 묶인 장소들 */
  onSelect: (ids: number[]) => void;
};

export function NaverPinMap({ pins, selected, hovered = null, focusKey = 0, onSelect }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [api, setApi] = useState<{ naver: NaverNS; map: NaverMap } | null>(null);
  const [failed, setFailed] = useState(false);
  const markers = useRef(new Map<string, Marker>());
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // 지도 만들기(한 번)
  useEffect(() => {
    let cancelled = false;
    loadNaver()
      .then((naver) => {
        if (cancelled || !boxRef.current) return;
        const map = new naver.maps.Map(boxRef.current, {
          center: new naver.maps.LatLng(37.5665, 126.978),
          zoom: 11,
          zoomControl: true,
          zoomControlOptions: { style: naver.maps.ZoomControlStyle.SMALL, position: naver.maps.Position.TOP_RIGHT },
          // 지도 위에서 마우스 휠을 굴리면 확대·축소(지도 밖에서는 페이지가 그대로 스크롤된다)
          scrollWheel: true,
          scaleControl: false,
          mapDataControl: false,
        });
        setApi({ naver, map });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  // 핀 그리기 + 모두 보이게 맞추기
  useEffect(() => {
    if (!api) return;
    const { naver, map } = api;
    markers.current.forEach((m) => m.setMap(null));
    markers.current.clear();
    for (const pin of pins) {
      const marker = new naver.maps.Marker({
        position: new naver.maps.LatLng(pin.lat, pin.lng),
        map,
        title: pin.title,
        icon: pinIcon(naver, false, pin.ids.length),
      });
      naver.maps.Event.addListener(marker, "click", () => onSelectRef.current(pin.ids));
      markers.current.set(pin.key, marker);
    }
    const lats = pins.map((p) => p.lat);
    const lngs = pins.map((p) => p.lng);
    // 한 곳이거나 아주 가까이 모여 있으면(약 200m 안) 가운데에 두고 동네가 보이게(모두 들어오게 맞추면 끝까지 확대된다)
    const close = pins.length > 0 && Math.max(...lats) - Math.min(...lats) < 0.002 && Math.max(...lngs) - Math.min(...lngs) < 0.002;
    if (close) {
      map.setCenter(new naver.maps.LatLng((Math.max(...lats) + Math.min(...lats)) / 2, (Math.max(...lngs) + Math.min(...lngs)) / 2));
      map.setZoom(16);
    } else if (pins.length > 1) {
      map.fitBounds(
        new naver.maps.LatLngBounds(
          new naver.maps.LatLng(Math.min(...lats), Math.min(...lngs)),
          new naver.maps.LatLng(Math.max(...lats), Math.max(...lngs)),
        ),
        { top: 40, right: 40, bottom: 40, left: 40 },
      );
    }
  }, [api, pins]);

  // 고른 장소·마우스 올린 장소가 든 핀 강조
  useEffect(() => {
    if (!api) return;
    const { naver } = api;
    for (const pin of pins) {
      const m = markers.current.get(pin.key);
      if (!m) continue;
      const on = pin.ids.some((id) => selected.includes(id) || id === hovered);
      m.setIcon(pinIcon(naver, on, pin.ids.length));
      m.setZIndex(on ? 10 : 1);
    }
  }, [api, pins, selected, hovered]);

  // 목록에서 누른 장소의 핀으로 옮기기. 옮기기·확대를 한 번에 해야 정확히 그 자리에 선다
  useEffect(() => {
    if (!api || !focusKey) return;
    const { naver, map } = api;
    const pin = pins.find((x) => x.ids.includes(selected[0]));
    if (!pin) return;
    const at = new naver.maps.LatLng(pin.lat, pin.lng);
    const zoom = Math.max(map.getZoom(), 16);
    if (typeof map.morph === "function") map.morph(at, zoom, { duration: 400 });
    else {
      map.setZoom(zoom, false);
      map.setCenter(at);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 누를 때(focusKey)만 옮긴다
  }, [api, focusKey]);

  if (failed) {
    return <p className={styles.mapError}>네이버 지도를 불러오지 못했어요. 아래 목록에서 장소를 확인해 주세요.</p>;
  }
  return <div ref={boxRef} className={styles.mapCanvas} role="region" aria-label="국내 장소 지도" />;
}
