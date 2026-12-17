"use client";

// 지도 페이지의 핀 지도와 장소 목록. 핀을 누르면 아래 목록의 그 장소로 옮겨 간다.
// 국내(기본)는 네이버 지도, 해외는 구글 지도로 보여 준다. 키가 없으면 지도 없이 목록만 보여 준다.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useSeoulToday } from "@/lib/use-seoul-today";
import Link from "next/link";
import { APIProvider, AdvancedMarker, Map, Pin, useMap } from "@vis.gl/react-google-maps";
import { Button, Tabs, Tag, TagGroup } from "@otbon/react";
import { formatDay, periodStatus, PLACE_KIND_LABEL } from "@duckeep/shared";
import type { MapList, MapPlace } from "@/lib/content";
import { ChevronRightIcon, ExternalIcon, MapPinIcon } from "@/components/icons";
import { hasNaverMap, NaverPinMap } from "./naver-pin-map";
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
  const [selected, setSelected] = useState<number | null>(null);
  const cardRefs = useRef(new globalThis.Map<number, HTMLLIElement>());
  const mapRef = useRef<HTMLDivElement>(null);

  // 카드의 "위치 보기": 위 지도에서 그 핀을 고르고, 지도가 보이게 올린다
  const showOnMap = (id: number) => {
    setSelected(id);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    mapRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  };

  const visible = useMemo(
    () =>
      places.filter((p) => {
        if (!inRegion(p, region)) return false;
        if (listId !== "all" && p.listId !== listId) return false;
        // 상설 매장은 늘 보인다. 아닌 곳은 연결된 일정이 끝나지 않았을 때(일정이 아직 없어도 보인다)
        if (!p.isPermanent) {
          // 일정이 아직 없는 장소는 보인다(저장하면 바로 지도에 나온다). 연결된 일정이 모두 끝났으면 숨긴다
          if (today && periodStatus(p.startsOn, p.endsOn, today)?.state === "ended") return false;
        }
        return true;
      }),
    [places, region, listId, today],
  );
  const pinned = visible.filter((p) => p.lat != null && p.lng != null);
  // 지금 고른 지역에 장소가 있는 저장 목록만 칩으로 보여 준다
  const regionLists = lists.filter((l) => places.some((p) => p.listId === l.id && inRegion(p, region)));
  const regionCount = (r: Region) => places.filter((p) => inRegion(p, r)).length;
  // 목록째 저장: 국내는 네이버지도, 해외는 구글맵 저장 목록으로 보낸다(지금 고른 지역에 장소가 있는 목록만)
  const saveable = regionLists.flatMap((l) => {
    const url = region === "kr" ? l.naverUrl : l.googleUrl;
    return url ? [{ id: l.id, name: l.name, url }] : [];
  });
  const showMap = region === "kr" ? hasNaverMap : !!API_KEY;

  const select = (id: number) => {
    setSelected(id);
    cardRefs.current.get(id)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <div className={styles.wrap}>
      {intro ? <div className={styles.intro}>{intro}</div> : null}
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
          setSelected(null);
        }}
        className={styles.tabs}
      />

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
            setSelected(null);
          }}
        >
          <Tag id="all">전체</Tag>
          {regionLists.map((l) => (
            <Tag key={l.id} id={String(l.id)}>
              {l.name}
            </Tag>
          ))}
        </TagGroup>
        </div>
      ) : null}

      {saveable.length ? (
        <section className={styles.save} aria-labelledby="save-title">
          <div>
            <h2 id="save-title" className={styles.saveTitle}>
              {region === "kr" ? "네이버지도에 한 번에 저장" : "구글맵에 한 번에 저장"}
            </h2>
            <p className={styles.saveDesc}>소개한 장소를 목록째 내 지도 앱 저장 목록에 담아요.</p>
          </div>
          <ul className={styles.saveList}>
            {saveable.map((l) => (
              <li key={l.id} className={styles.saveRow}>
                <span className={styles.saveName}>{l.name}</span>
                <Button href={l.url} isExternal variant="outline" size="sm" iconEnd={<ExternalIcon />}>
                  저장하기
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {showMap ? (
        <div className={styles.map} ref={mapRef}>
          {region === "kr" ? (
            <NaverPinMap places={pinned} selected={selected} onSelect={select} />
          ) : (
            <APIProvider apiKey={API_KEY} language="ko">
              <PinMap places={pinned} selected={selected} onSelect={select} />
            </APIProvider>
          )}
        </div>
      ) : null}

      <div className={styles.listHead}>
        <span className={styles.count}>장소 {visible.length}곳</span>
      </div>

      {visible.length ? (
        <ul className={styles.list}>
          {visible.map((p) => {
            const status = today ? periodStatus(p.startsOn, p.endsOn, today) : null;
            const period = p.startsOn || p.endsOn ? `${formatDay(p.startsOn) ?? ""} ~ ${formatDay(p.endsOn) ?? ""}` : null;
            return (
              <li
                key={p.id}
                ref={(el) => {
                  if (el) cardRefs.current.set(p.id, el);
                  else cardRefs.current.delete(p.id);
                }}
                className={`${styles.card} ${selected === p.id ? styles.selected : ""}`}
              >
                {/* 카카오맵 목록처럼: 이름(+종류) → 상태·기간 → 주소 → 소개한 글 → 같은 모양의 두 버튼 */}
                <h2 className={styles.name}>
                  {p.name}
                  <span className={styles.kind}>{PLACE_KIND_LABEL[p.kind]}</span>
                </h2>
                {/* 상태: 행사(진행 중·곧 시작)는 채운 초록, 상설은 반투명 초록 유리. 끝난 행사는 상설 매장에서 표시하지 않는다 */}
                {p.isPermanent || (status && status.state !== "ended") ? (
                  <div className={styles.status}>
                    {p.isPermanent ? <span className={styles.permanent}>상설</span> : null}
                    {status && status.state !== "ended" ? (
                      <>
                        <span className={styles.event}>{eventLabel(status, p.isPermanent)}</span>
                        {period ? <span className={styles.period}>{period}</span> : null}
                      </>
                    ) : null}
                  </div>
                ) : null}
                {p.address ? <p className={styles.address}>{p.address}</p> : null}
                {p.posts.length || p.schedules.length ? (
                  <ul className={styles.posts} aria-label="소개한 일정과 글">
                    {p.schedules.map((sc) => (
                      <li key={`s${sc.id}`}>
                        <Link href={sc.href} className={styles.postLink}>
                          <span className={styles.postKind}>일정</span>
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
                {/* 이 페이지 지도에서 보기 / 지도 앱으로 길찾기. 둘 다 같은 모양·너비(카카오맵 "지도 | 길찾기") */}
                <div className={styles.actions}>
                  {showMap && p.lat != null ? (
                    <Button variant="outline" size="sm" iconStart={<MapPinIcon />} onPress={() => showOnMap(p.id)} isFullWidth>
                      지도에서 보기
                    </Button>
                  ) : null}
                  {p.naverUrl ? (
                    <Button
                      href={p.naverUrl}
                      isExternal
                      onPress={() => track({ kind: "route", placeId: p.id })}
                      variant="outline"
                      size="sm"
                      iconEnd={<ExternalIcon />}
                      isFullWidth
                    >
                      네이버지도 길찾기
                    </Button>
                  ) : null}
                  {p.googleUrl ? (
                    <Button
                      href={p.googleUrl}
                      isExternal
                      onPress={() => track({ kind: "route", placeId: p.id })}
                      variant="outline"
                      size="sm"
                      iconEnd={<ExternalIcon />}
                      isFullWidth
                    >
                      구글맵 길찾기
                    </Button>
                  ) : null}
                </div>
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
  );
}

function PinMap({ places, selected, onSelect }: { places: MapPlace[]; selected: number | null; onSelect: (id: number) => void }) {
  const colors = useTokenColors();
  const map = useMap();

  // 고른 장소로 지도를 옮긴다
  useEffect(() => {
    const p = places.find((x) => x.id === selected);
    if (map && p?.lat != null && p.lng != null) {
      map.panTo({ lat: p.lat, lng: p.lng });
      if ((map.getZoom() ?? 0) < 14) map.setZoom(15);
    }
  }, [map, places, selected]);

  // 보이는 장소가 바뀌면 모두 들어오게 맞춘다
  useEffect(() => {
    if (!map || !places.length) return;
    const lats = places.map((p) => p.lat!);
    const lngs = places.map((p) => p.lng!);
    // 한 곳이거나 아주 가까이 모여 있으면(약 200m 안) 가운데에 두고 동네가 보이게(끝까지 확대되지 않게)
    if (Math.max(...lats) - Math.min(...lats) < 0.002 && Math.max(...lngs) - Math.min(...lngs) < 0.002) {
      map.setCenter({ lat: (Math.max(...lats) + Math.min(...lats)) / 2, lng: (Math.max(...lngs) + Math.min(...lngs)) / 2 });
      map.setZoom(15);
      return;
    }
    map.fitBounds(
      { north: Math.max(...lats), south: Math.min(...lats), east: Math.max(...lngs), west: Math.min(...lngs) },
      40,
    );
  }, [map, places]);

  return (
    <Map
      mapId={MAP_ID}
      // 해외 지도(구글)는 장소가 아직 없을 때 일본 전체가 보이게(덕질 여행지로 가장 많이 가는 곳)
      defaultCenter={{ lat: 36.2, lng: 138.25 }}
      defaultZoom={5}
      gestureHandling="cooperative"
      disableDefaultUI
      zoomControl
      clickableIcons={false}
      className={styles.mapCanvas}
    >
      {places.map((p) => (
        <AdvancedMarker key={p.id} position={{ lat: p.lat!, lng: p.lng! }} title={p.name} onClick={() => onSelect(p.id)} zIndex={selected === p.id ? 10 : 1}>
          {colors ? (
            <Pin
              background={colors.bg}
              borderColor={colors.border}
              glyphColor={colors.glyph}
              scale={selected === p.id ? 1.3 : 1}
            />
          ) : null}
        </AdvancedMarker>
      ))}
    </Map>
  );
}

/** 행사 상태 글자: 진행 중이면 "진행 중"(상설 매장은 "행사 중")과 마감 D-day, 곧 시작이면 D-day */
function eventLabel(status: NonNullable<ReturnType<typeof periodStatus>>, isPermanent: boolean): string {
  if (status.state === "upcoming") return status.label;
  const head = isPermanent ? "행사 중" : "진행 중";
  const rest = status.label.replace(/^진행 중\s*·?\s*/, "");
  return rest ? `${head} · ${rest}` : head;
}
