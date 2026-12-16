"use client";

// 홈 위쪽: 작품 칩 + "이번 주 덕질 일정". 칩은 페이지를 바꾸지 않고 바로 아래 일정만 거른다.
// 기본은 [전체](여러 작품이 섞여 보인다). 작품을 고르면 제목 옆에 "그 작품 모아보기 ›"가 나와 작품 화면으로 간다.
// 칩 순서: 내 관심 작품(★) → 지금 열린 일정이 많은 작품 → 나머지. 끝의 "+ 고르기"로 관심 작품을 정한다.
import { useState } from "react";
import { scheduleStatus } from "@duckeep/shared";
import type { ScheduleCard } from "@/lib/content";
import { favoriteTags } from "@/lib/saved";
import { useSeoulToday } from "@/lib/use-seoul-today";
import { StarIcon } from "@/components/icons";
import { FavoritePicker, type FandomTag } from "@/components/schedule/favorite-picker";
import { PosterRail } from "./poster-rail";
import styles from "./home.module.css";

const ALL = "@all";

export function HomeSchedules({ schedules, fandomTags }: { schedules: ScheduleCard[]; fandomTags: FandomTag[] }) {
  const today = useSeoulToday();
  const favorites = new Set(favoriteTags.useList().map((f) => f.id));
  const [work, setWork] = useState<string>(ALL);

  const inWork = (s: ScheduleCard, w: string) => s.tags.some((t) => t.name === w || t.work === w);
  const live = today ? schedules.filter((s) => scheduleStatus(s.startsOn, s.endsOn, today).state !== "ended") : schedules;
  const works = fandomTags.filter((t) => t.kind === "work").map((t) => t.name);
  const count = (w: string) => live.filter((s) => inWork(s, w)).length;
  const ordered = [...works].sort(
    (a, b) => Number(favorites.has(b)) - Number(favorites.has(a)) || count(b) - count(a) || a.localeCompare(b, "ko"),
  );
  // 관심 작품이 아니면서 지금 일정도 없는 작품은 칩에서 뺀다(눌러도 빈 화면이라)
  const chips = ordered.filter((w) => favorites.has(w) || count(w) > 0).slice(0, 30);
  const selected = work !== ALL && chips.includes(work) ? work : ALL;
  const shown = selected === ALL ? schedules : schedules.filter((s) => inWork(s, selected));

  // 칩 옆 작은 숫자: 지금 열려 있거나 다가오는 일정 수
  const chip = (id: string, label: string, n: number, star = false) => (
    <li key={id}>
      <button
        type="button"
        className={`${styles.chip} ${selected === id ? styles.chipOn : ""}`}
        aria-pressed={selected === id}
        aria-label={`${label} 일정 ${n}개`}
        onClick={() => setWork(id)}
      >
        {star ? <StarIcon filled /> : null}
        {label}
        <span className={styles.chipCount}>{n}</span>
      </button>
    </li>
  );

  return (
    <>
      <div className={styles.top}>
        <ul className={styles.chipRow} aria-label="작품으로 거르기">
          {chip(ALL, "전체", live.length)}
          {chips.map((w) => chip(w, w, count(w), favorites.has(w)))}
          <li>
            <FavoritePicker tags={fandomTags} label={favorites.size ? "바꾸기" : "관심 작품"} trigger="chip" />
          </li>
        </ul>
      </div>
      <PosterRail
        schedules={shown}
        more={selected === ALL ? { href: "/schedule", label: "전체 일정" } : { href: `/tag/${encodeURIComponent(selected)}`, label: `${selected} 모아보기` }}
        emptyText={selected === ALL ? undefined : `${selected}의 다가오는 일정이 아직 없어요`}
      />
    </>
  );
}
