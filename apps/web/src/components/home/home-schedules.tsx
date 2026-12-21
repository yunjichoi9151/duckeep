"use client";

// 홈 위쪽: 작품 칩 + "이번 주 덕질 일정". 칩은 페이지를 바꾸지 않고 바로 아래 일정만 거른다.
// 기본은 [전체](여러 작품이 섞여 보인다). 작품 칩은 켜고 끄는 단추라 여러 개를 함께 고를 수 있고, 다 끄면 다시 [전체].
// 하나를 고르면 "그 작품 모아보기 ›"(작품 화면), 여러 개면 "고른 작품 모아보기 ›"(일정 화면에서 그 작품들만)로 간다.
// 칩 순서: [전체] → 내 관심 작품(★) → 지금 열린 일정이 많은 순. 일정이 0개인 작품도 모두 보여
// 어떤 작품들을 다루는지 한눈에 보이게 한다(숫자는 1개 이상일 때만). 칩 모양은 일정 유무와 상관없이 하나. 끝의 "+ 고르기"로 관심 작품을 정하고,
// 관심 작품 칩의 별을 누르면 바로 뺀다.
import { useRef, useState } from "react";
import { toast } from "@otbon/react";
import { scheduleStatus } from "@duckeep/shared";
import type { ScheduleCard } from "@/lib/content";
import { favoriteTags } from "@/lib/saved";
import { useSeoulToday } from "@/lib/use-seoul-today";
import { useHydrated } from "@/lib/use-hydrated";
import { StarIcon } from "@/components/icons";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import { FavoritePicker, type FandomTag } from "@/components/schedule/favorite-picker";
import { useDragScroll } from "@/lib/use-drag-scroll";
import { PosterRail } from "./poster-rail";
import { FreshRail } from "./fresh-rail";
import styles from "./home.module.css";

const ALL = "@all";

export function HomeSchedules({ schedules, fandomTags, renderDay }: { schedules: ScheduleCard[]; fandomTags: FandomTag[]; renderDay: string }) {
  // 브라우저가 오늘 날짜를 알기 전(첫 화면)에는 서버가 그린 날로 센다. 숫자·목록이 그렸다가 바뀌어 보이지 않게
  const today = useSeoulToday() ?? renderDay;
  const favorites = new Set(favoriteTags.useList().map((f) => f.id));
  const [picked, setPicked] = useState<string[]>([]);
  const hydrated = useHydrated();
  const rowRef = useRef<HTMLUListElement>(null);
  useDragScroll(rowRef);

  const inWork = (s: ScheduleCard, w: string) => s.tags.some((t) => t.name === w || t.work === w);
  const live = schedules.filter((s) => scheduleStatus(s.startsOn, s.endsOn, today, s.kind, s.monthOnly).state !== "ended");
  const works = fandomTags.filter((t) => t.kind === "work").map((t) => t.name);
  const count = (w: string) => live.filter((s) => inWork(s, w)).length;
  const ordered = [...works].sort(
    (a, b) => Number(favorites.has(b)) - Number(favorites.has(a)) || count(b) - count(a) || a.localeCompare(b, "ko"),
  );
  const chips = ordered;
  const selected = picked.filter((w) => chips.includes(w));
  const isOn = (id: string) => (id === ALL ? selected.length === 0 : selected.includes(id));
  // 작품 칩은 켜고 끈다. [전체]를 누르면 다 끈다(다 꺼지면 저절로 전체)
  // 빠르게 연달아 눌러도 앞의 선택이 사라지지 않게 늘 최신 상태에서 바꾼다
  const toggle = (id: string) =>
    setPicked((prev) => {
      if (id === ALL) return [];
      const cur = prev.filter((w) => chips.includes(w));
      return cur.includes(id) ? cur.filter((w) => w !== id) : [...cur, id];
    });
  const shown = selected.length ? schedules.filter((s) => selected.some((w) => inWork(s, w))) : schedules;
  const one = selected.length === 1 ? selected[0] : null;

  // 칩 옆 작은 숫자: 지금 열려 있거나 다가오는 일정 수.
  // 관심 작품 칩의 별은 따로 누를 수 있는 단추: 누르면 관심 작품에서 빠진다(칩을 누르면 그 작품으로 거르기)
  const chip = (id: string, label: string, n: number, star = false) => (
    <li key={id} className={styles.chipItem}>
      <button
        type="button"
        className={`${styles.chip} ${star ? styles.chipStarred : ""} ${isOn(id) ? styles.chipOn : ""}`}
        aria-pressed={isOn(id)}
        aria-label={n > 0 ? `${label} 일정 ${n}개` : `${label} 일정 없음`}
        onClick={() => toggle(id)}
      >
        {label}
        {n > 0 ? <span className={styles.chipCount}>{n}개</span> : null}
      </button>
      {star ? (
        <button
          type="button"
          className={styles.chipStar}
          aria-label={`${label} 관심 작품에서 빼기`}
          title="관심 작품에서 빼기"
          onClick={() => {
            favoriteTags.toggle({ id, kind: "work" });
            toast.show({ message: `${label}을(를) 관심 작품에서 뺐어요` });
          }}
        >
          <StarIcon filled />
        </button>
      ) : null}
    </li>
  );

  return (
    <>
      {/* 작품 칩은 옆으로 밀고, 관심 작품 고르기는 칩이 많아도 보이게 오른쪽에 붙여 둔다 */}
      <div className={`${styles.top} ${styles.chipBar}`}>
        <ul ref={rowRef} className={styles.chipRow} aria-label="작품으로 거르기" data-fav-wait={hydrated ? undefined : ""}>
          {chip(ALL, "전체", live.length)}
          {chips.map((w) => chip(w, w, count(w), favorites.has(w)))}
        </ul>
        <FavoritePicker tags={fandomTags} label={favorites.size ? "바꾸기" : "관심 작품"} trigger="chip" />
      </div>
      <PosterRail
        schedules={shown}
        renderDay={renderDay}
        more={
          !selected.length
            ? { href: "/schedule", label: "전체 일정" }
            : one
              ? { href: `/tag/${encodeURIComponent(one)}`, label: `${one} 모아보기` }
              : { href: `/schedule?tags=${encodeURIComponent(selected.join(","))}`, label: `고른 작품 ${selected.length}개 모아보기` }
        }
        emptyText={!selected.length ? undefined : one ? `${one}의 다가오는 일정이 아직 없어요` : "고른 작품들의 다가오는 일정이 아직 없어요"}
        emptyAction={one && MEMBERS_ENABLED ? { href: `/schedule/new?tag=${encodeURIComponent(one)}`, label: "알고 있는 일정 올리기" } : undefined}
      />
      {/* 작품을 골랐으면 고른 작품들의 새 일정만. 더 보기는 일정 화면의 '새로 올라온' 탭(고른 작품만) */}
      <FreshRail
        schedules={shown}
        renderDay={renderDay}
        moreHref={selected.length ? `/schedule?view=new&tags=${encodeURIComponent(selected.join(","))}` : undefined}
      />
    </>
  );
}
