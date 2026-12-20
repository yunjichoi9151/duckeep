"use client";

// 지도 페이지의 핀 지도와 장소 목록. 목록의 장소를 누르면 지도가 그 자리로 가고, 핀을 누르면 목록에서 그 장소를 보여 준다.
// 국내(기본)는 네이버 지도, 해외는 구글 지도로 보여 준다. 키가 없으면 지도 없이 목록만 보여 준다.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useSeoulToday } from "@/lib/use-seoul-today";
import Link from "next/link";
import { APIProvider, AdvancedMarker, Map, Pin, useMap } from "@vis.gl/react-google-maps";
import { Button, Menu, Tabs, Tag, TagGroup } from "@otbon/react";
import { compareSchedules, formatPeriod, isAnimeKind, periodStatus, scheduleStatus } from "@duckeep/shared";
import type { MapList, MapPlace } from "@/lib/content";
import { BookmarkIcon, ChevronRightIcon, ExternalIcon } from "@/components/icons";
import { hasNaverMap, NaverPinMap, type MapPin } from "./naver-pin-map";
import { track } from "@/components/post/track";
import styles from "./place-map.module.css";

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAP_ID || "DEMO_MAP_ID";
const noSubscribe = () => () => {};

/** 옷본 토큰 색을 지도 핀에 쓴다(지도 API는 CSS 변수를 못 읽어 값을 꺼내 넘긴다) */
type PinColors = { bg: string; border: string; glyph: string };
let colorCache: PinColors | null = null;
function useTokenColors(): PinColors | null {
  return useSyncExternalStore(
    noSubscribe,
    () => {
      if (!colorCache) {
        const cs = getComputedStyle(document.documentElement);
        const v = (name: string) => cs.getPropertyValue(name).trim();
        colorCache = { bg: v("--ob-color-bg-accent"), border: v("--ob-color-bg-accent-pressed"), glyph: v("--ob-color-fg-on-accent") };
      }
      return colorCache;
    },
    () => null,
  );
}

type Region = "kr" | "abroad";
const inRegion = (p: MapPlace, region: Region) => (region === "kr" ? p.country === "KR" : p.country !== "KR");

export function PlaceMap({ places, lists, intro }: { places: MapPlace[]; lists: MapList[]; intro?: ReactNode }) {
  const today = useSeoulToday();
  const [region, setRegion] = useState<Region>("kr");
  const [listId, setListId] = useState<number | "all">("all");
  // 고른 장소들(같은 건물 핀을 누르면 여러 곳)
  const [selected, setSelected] = useState<number[]>([]);
  const [hovered, setHovered] = useState<number | null>(null);
  // 목록에서 누를 때마다 올려서, 같은 장소를 다시 눌러도 지도가 그 자리로 간다
  const [focusKey, setFocusKey] = useState(0);
  const cardRefs = useRef(new globalThis.Map<number, HTMLLIElement>());
  const mapRef = useRef<HTMLDivElement>(null);

  const visible = useMemo(
    () =>
      places.filter((p) => {
        if (!inRegion(p, region)) return false;
        if (listId !== "all" && p.listId !== listId) return false;
        // 상설 매장은 늘 보인다. 아닌 곳은 연결된 일정이 끝나지 않았을 때(일정이 아직 없어도 보인다)
        if (!p.isPermanent && today && periodStatus(p.startsOn, p.endsOn, today)?.state === "ended") return false;
        return true;
      }),
    [places, region, listId, today],
  );
  // 좌표가 같은 장소(같은 건물 다른 층 등)는 핀 하나로 묶는다
  const pins = useMemo(() => {
    const byKey = new globalThis.Map<string, MapPin>();
    for (const p of visible) {
      if (p.lat == null || p.lng == null) continue;
      const key = `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`;
      const pin = byKey.get(key);
      if (pin) pin.ids.push(p.id);
      else byKey.set(key, { key, ids: [p.id], lat: p.lat, lng: p.lng, title: p.name });
    }
    // 핀 이름(마우스를 올리면 보이는 말): "첫 장소 외 n곳"
    return [...byKey.values()].map((pin) => (pin.ids.length > 1 ? { ...pin, title: `${pin.title} 외 ${pin.ids.length - 1}곳` } : pin));
  }, [visible]);
  // 지금 고른 지역에 장소가 있는 저장 목록만 칩으로 보여 준다
  const regionLists = lists.filter((l) => places.some((p) => p.listId === l.id && inRegion(p, region)));
  const regionCount = (r: Region) => places.filter((p) => inRegion(p, r)).length;
  // 목록째 저장: 국내는 네이버지도, 해외는 구글맵. 목록마다 따로 저장돼 있어서 목록별로 링크를 둔다
  const saveable = regionLists.flatMap((l) => {
    const url = region === "kr" ? l.naverUrl : l.googleUrl;
    return url ? [{ id: l.id, name: l.name, url }] : [];
  });
  const showMap = region === "kr" ? hasNaverMap : !!API_KEY;
  // 목록 칩 옆 숫자: 그 목록에서 지금 지도에 보이는 장소 수
  const shownInRegion = (p: MapPlace) =>
    inRegion(p, region) && (p.isPermanent || !today || periodStatus(p.startsOn, p.endsOn, today)?.state !== "ended");
  const listCount = (id: number | "all") => places.filter((p) => shownInRegion(p) && (id === "all" || p.listId === id)).length;
  const appName = region === "kr" ? "네이버지도" : "구글맵";

  // 목록의 장소를 누르면: 고르고, 지도를 그 자리로. 좁은 화면은 지도가 위에 있어서 지도가 보이게 올린다
  const focusPlace = (p: MapPlace) => {
    setSelected([p.id]);
    if (!showMap || p.lat == null) return;
    setFocusKey((k) => k + 1);
    if (!window.matchMedia("(min-width: 960px)").matches) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      mapRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    }
  };

  // 지도의 핀을 누르면: 목록에서 그 핀의 장소(같은 건물이면 모두)를 고르고 첫 장소가 보이게 옮긴다
  const selectFromMap = (ids: number[]) => {
    setSelected(ids);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    cardRefs.current.get(ids[0])?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
  };

  // 내 지도 앱에 상설 매장 목록째 저장. 목록마다 따로 저장돼 있어서 여럿이면 누르면 목록을 고른다.
  // 목록에는 상설 매장만 있다(행사 장소는 각 장소의 지도 링크로 연다). 넓은 화면은 지도 위 왼쪽 위, 좁은 화면은 지도 아래
  const saveControl = saveable.length ? (
    <>
      {saveable.length === 1 ? (
        <Button href={saveable[0].url} isExternal size="sm" variant="primary" iconStart={<BookmarkIcon />}>
          {appName}에 상설 매장 저장
        </Button>
      ) : (
        <Menu
          label={`${appName}에 저장할 상설 매장 목록`}
          title={`${appName}에 상설 매장 저장`}
          placement="bottom start"
          trigger={
            <Button size="sm" variant="primary" iconStart={<BookmarkIcon />}>
              {appName}에 상설 매장 저장
            </Button>
          }
          items={saveable.map((l) => ({ id: String(l.id), label: l.name, icon: <ExternalIcon /> }))}
          onAction={(key) => {
            const l = saveable.find((x) => String(x.id) === key);
            if (l) window.open(l.url, "_blank", "noopener,noreferrer");
          }}
        />
      )}
    </>
  ) : null;

  return (
    <div className={styles.wrap}>
      {/* 좁은 화면: 머리·탭·칩 → 지도 → 목록. 넓은 화면: 왼쪽(머리·탭·칩 위, 목록 아래) + 오른쪽 지도(맨 위에 붙어 따라 내려옴) */}
      <div className={styles.sideTop}>
      {intro ? <div className={styles.intro}>{intro}</div> : null}
      {/* 해외 장소가 아직 없으면 국내 하나뿐이라 탭을 두지 않는다 */}
      {regionCount("abroad") > 0 || region === "abroad" ? (
      <Tabs
        accessibilityLabel="지역"
        items={[
          { id: "kr", label: "국내", count: regionCount("kr") },
          { id: "abroad", label: "해외", count: regionCount("abroad") },
        ]}
        selectedId={region}
        onChange={(id) => {
          setRegion(id as Region);
          setListId("all");
          setSelected([]);
        }}
        className={styles.tabs}
      />
      ) : null}

      {regionLists.length ? (
        <div className={styles.chips}>
          <TagGroup
            label="목록"
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={[String(listId)]}
            onSelectionChange={(keys) => {
              const key = [...keys][0];
              setListId(key === "all" || key == null ? "all" : Number(key));
              setSelected([]);
            }}
          >
            <Tag id="all">{`전체 ${listCount("all")}`}</Tag>
            {regionLists.map((l) => (
              <Tag key={l.id} id={String(l.id)}>
                {`${l.name} ${listCount(l.id)}`}
              </Tag>
            ))}
          </TagGroup>
        </div>
      ) : null}

      </div>

      {showMap ? (
        <div className={styles.map} ref={mapRef}>
          {saveControl ? <div className={styles.saveOnMap}>{saveControl}</div> : null}
          {region === "kr" ? (
            <NaverPinMap pins={pins} selected={selected} hovered={hovered} focusKey={focusKey} onSelect={selectFromMap} />
          ) : (
            <APIProvider apiKey={API_KEY} language="ko">
              <PinMap pins={pins} selected={selected} hovered={hovered} focusKey={focusKey} onSelect={selectFromMap} />
            </APIProvider>
          )}
        </div>
      ) : null}
      {/* 좁은 화면: 지도를 가리지 않게 저장 단추는 지도 바로 아래 */}
      {showMap && saveControl ? <div className={styles.saveBelowMap}>{saveControl}</div> : null}

      <div className={styles.sideList}>
      {visible.length ? (
        <ul className={styles.list}>
          {visible.map((p) => {
            const live = today
              ? p.schedules.filter((sc) => scheduleStatus(sc.startsOn, sc.endsOn, today, sc.kind, sc.monthOnly).state !== "ended").sort((a, b) => compareSchedules(a, b, today))
              : [];
            const appUrl = p.naverUrl ?? p.googleUrl;
            return (
              <li
                key={p.id}
                ref={(el) => {
                  if (el) cardRefs.current.set(p.id, el);
                  else cardRefs.current.delete(p.id);
                }}
                className={`${styles.card} ${selected.includes(p.id) ? styles.selected : ""}`}
                // 줄 어디를 눌러도 지도에서 그 장소를 보여 준다(안의 링크는 링크대로)
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest("a")) return;
                  focusPlace(p);
                }}
                onMouseEnter={() => setHovered(p.id)}
                onMouseLeave={() => setHovered((h) => (h === p.id ? null : h))}
              >
                <div className={styles.cardHead}>
                  {/* 키보드로도 고를 수 있게 이름이 버튼이다 */}
                  <button type="button" className={styles.name} aria-pressed={selected.includes(p.id)} onClick={() => focusPlace(p)}>
                    {p.name}
                  </button>
                  {p.isPermanent ? <span className={styles.permanent}>상설</span> : null}
                  {/* 지도 앱에서 열기: 이름 줄 오른쪽 끝 작은 아이콘 */}
                  {appUrl ? (
                    <a
                      href={appUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.appLink}
                      aria-label={`${p.name} ${p.naverUrl ? "네이버지도" : "구글맵"}에서 열기`}
                      title={p.naverUrl ? "네이버지도에서 열기" : "구글맵에서 열기"}
                      onClick={() => track({ kind: "route", placeId: p.id })}
                    >
                      <span className={styles.appLinkText}>{p.naverUrl ? "네이버지도" : "구글맵"}</span>
                      <ExternalIcon />
                    </a>
                  ) : null}
                </div>
                {p.address ? <p className={styles.address}>{p.address}</p> : null}

                {live.length || p.posts.length ? (
                  <ul className={styles.posts} aria-label="이곳의 일정과 추천 글">
                    {live.map((sc) => (
                      <li key={`s${sc.id}`}>
                        <Link href={sc.href} className={styles.postLink} title={formatPeriod(sc.startsOn, sc.endsOn, sc.monthOnly, today?.slice(0, 4))}>
                          <Dday startsOn={sc.startsOn} endsOn={sc.endsOn} kind={sc.kind} monthOnly={sc.monthOnly} today={today!} />
                          <span className={styles.postTitle}>{sc.title}</span>
                          <ChevronRightIcon />
                        </Link>
                      </li>
                    ))}
                    {p.posts.map((post) => (
                      <li key={post.id}>
                        <Link href={post.href} className={styles.postLink}>
                          <span className={styles.postKind}>추천</span>
                          <span className={styles.postTitle}>{post.title}</span>
                          <ChevronRightIcon />
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}

              </li>
            );
          })}
        </ul>
      ) : (
        <p className={styles.empty}>
          {regionCount(region) ? "조건에 맞는 장소가 없어요." : region === "kr" ? "아직 소개한 국내 장소가 없어요." : "아직 소개한 해외 장소가 없어요."}
        </p>
      )}
      </div>
    </div>
  );
}

/** 일정 앞 작은 꼬리표: 진행 중이면 "마감 D-n"(채운 초록), 곧 열리면 "오픈 D-n"(연한 초록). 하루짜리 당일은 "오늘".
 *  판매는 일정 화면과 같은 글자("판매 D-n" · "오늘 판매 시작" · "3월 판매 예정" 등) */
function Dday({ startsOn, endsOn, kind, monthOnly, today }: { startsOn: string; endsOn: string | null; kind: string; monthOnly: boolean; today: string }) {
  const days = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
  const status = scheduleStatus(startsOn, endsOn, today, kind, monthOnly);
  const st = status.state;
  let text: string;
  if (monthOnly || kind === "release" || kind === "preorder" || isAnimeKind(kind)) text = status.label;
  else if (st === "upcoming") text = `오픈 D-${days(today, startsOn)}`;
  else if (!endsOn || endsOn === startsOn) text = "오늘";
  else {
    const left = days(today, endsOn);
    text = left === 0 ? "오늘 마감" : `마감 D-${left}`;
  }
  return <span className={`${styles.dday} ${st === "upcoming" ? styles.ddaySoon : ""}`}>{text}</span>;
}

function PinMap({
  pins,
  selected,
  hovered = null,
  focusKey = 0,
  onSelect,
}: {
  pins: MapPin[];
  selected: number[];
  hovered?: number | null;
  focusKey?: number;
  onSelect: (ids: number[]) => void;
}) {
  const colors = useTokenColors();
  const map = useMap();

  // 목록에서 누른 장소의 핀으로 지도를 옮긴다(누를 때마다)
  useEffect(() => {
    if (!map || !focusKey) return;
    const pin = pins.find((x) => x.ids.includes(selected[0]));
    if (!pin) return;
    if ((map.getZoom() ?? 0) < 15) map.setZoom(15);
    map.setCenter({ lat: pin.lat, lng: pin.lng });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 누를 때(focusKey)만 옮긴다
  }, [map, focusKey]);

  // 보이는 장소가 바뀌면 모두 들어오게 맞춘다
  useEffect(() => {
    if (!map || !pins.length) return;
    const lats = pins.map((p) => p.lat);
    const lngs = pins.map((p) => p.lng);
    // 한 곳이거나 아주 가까이 모여 있으면(약 200m 안) 가운데에 두고 동네가 보이게(끝까지 확대되지 않게)
    if (Math.max(...lats) - Math.min(...lats) < 0.002 && Math.max(...lngs) - Math.min(...lngs) < 0.002) {
      map.setCenter({ lat: (Math.max(...lats) + Math.min(...lats)) / 2, lng: (Math.max(...lngs) + Math.min(...lngs)) / 2 });
      map.setZoom(15);
      return;
    }
    map.fitBounds({ north: Math.max(...lats), south: Math.min(...lats), east: Math.max(...lngs), west: Math.min(...lngs) }, 40);
  }, [map, pins]);
  const finePointer = typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;

  return (
    <Map
      mapId={MAP_ID}
      // 해외 지도(구글)는 장소가 아직 없을 때 일본 전체가 보이게(덕질 여행지로 가장 많이 가는 곳)
      defaultCenter={{ lat: 36.2, lng: 138.25 }}
      defaultZoom={5}
      // 마우스가 있으면 휠로 바로 확대·축소, 손가락 화면은 두 손가락으로(한 손가락은 페이지 스크롤에 양보)
      gestureHandling={finePointer ? "greedy" : "cooperative"}
      disableDefaultUI
      zoomControl
      clickableIcons={false}
      className={styles.mapCanvas}
    >
      {pins.map((pin) => {
        const on = pin.ids.some((id) => selected.includes(id) || id === hovered);
        return (
          <AdvancedMarker key={pin.key} position={{ lat: pin.lat, lng: pin.lng }} title={pin.title} onClick={() => onSelect(pin.ids)} zIndex={on ? 10 : 1}>
            {colors ? (
              <Pin
                background={colors.bg}
                borderColor={colors.border}
                glyphColor={colors.glyph}
                glyph={pin.ids.length > 1 ? String(pin.ids.length) : undefined}
                scale={on ? 1.3 : 1}
              />
            ) : null}
          </AdvancedMarker>
        );
      })}
    </Map>
  );
}
