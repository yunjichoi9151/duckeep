"use client";

// 일정 페이지의 목록과 필터. 이번 주(월~일)·다가오는·지난, 종류, 국내·해외·온라인, 내 최애만.
import { useState } from "react";
import { EmptyState, SegmentedControl, Switch, Tag, TagGroup } from "@otbon/react";
import { compareSchedules, overlaps, SCHEDULE_KIND_LABEL, scheduleKindGroup, scheduleStatus, weekOf, type ScheduleKind } from "@duckeep/shared";
import type { ScheduleCard } from "@/lib/content";
import { favoriteTags } from "@/lib/saved";
import { useSeoulToday } from "@/lib/use-seoul-today";
import { matchesFavorites } from "./match";
import { ScheduleList } from "./schedule-list";
import styles from "./schedule.module.css";

type View = "week" | "upcoming" | "past";
type Region = "all" | "kr" | "abroad" | "online";

const VIEWS = [
  { id: "week", label: "이번 주" },
  { id: "upcoming", label: "다가오는" },
  { id: "past", label: "지난" },
];
const REGIONS = [
  { id: "all", label: "전체" },
  { id: "kr", label: "국내" },
  { id: "abroad", label: "해외" },
  { id: "online", label: "온라인" },
];

function regionOf(s: ScheduleCard): Exclude<Region, "all"> {
  if (!s.place) return "online";
  return s.place.country === "KR" ? "kr" : "abroad";
}

export function ScheduleBrowser({ schedules }: { schedules: ScheduleCard[] }) {
  const today = useSeoulToday();
  const favorites = new Set(favoriteTags.useList().map((f) => f.id));
  const [view, setView] = useState<View>("week");
  const [region, setRegion] = useState<Region>("all");
  const [kind, setKind] = useState<ScheduleKind | "all">("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  if (!today) return null;
  const week = weekOf(today);
  const kinds = [...new Set(schedules.map((s) => scheduleKindGroup(s.kind)))];

  const filtered = schedules
    .filter((s) => {
      const state = scheduleStatus(s.startsOn, s.endsOn, today).state;
      if (view === "week") return state !== "ended" && overlaps(s.startsOn, s.endsOn, week.start, week.end);
      if (view === "upcoming") return state !== "ended" && s.startsOn > week.end;
      return state === "ended";
    })
    .filter((s) => region === "all" || regionOf(s) === region)
    .filter((s) => kind === "all" || scheduleKindGroup(s.kind) === kind)
    .filter((s) => !onlyFavorites || matchesFavorites(s.tags, favorites))
    .sort((a, b) => compareSchedules(a, b, today));

  const label = VIEWS.find((v) => v.id === view)!.label;

  return (
    <>
      <div className={styles.filters}>
        <SegmentedControl label="기간" items={VIEWS} value={view} onChange={(v) => setView(v as View)} />
        <SegmentedControl label="지역" items={REGIONS} value={region} onChange={(v) => setRegion(v as Region)} size="sm" />
        {kinds.length > 1 ? (
          <TagGroup
            label="종류"
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={[kind]}
            onSelectionChange={(keys) => setKind(([...keys][0] as ScheduleKind | "all") ?? "all")}
            isWrapping={false}
          >
            {[
              <Tag key="all" id="all">
                전체
              </Tag>,
              ...kinds.map((k) => (
                <Tag key={k} id={k}>
                  {SCHEDULE_KIND_LABEL[k]}
                </Tag>
              )),
            ]}
          </TagGroup>
        ) : null}
        <Switch
          isSelected={onlyFavorites}
          onChange={setOnlyFavorites}
          isDisabled={!favorites.size}
          description={favorites.size ? undefined : "최애 페이지에서 ☆를 눌러 즐겨찾기하면 쓸 수 있어요"}
        >
          내 최애만
        </Switch>
      </div>
      {filtered.length ? (
        <ScheduleList items={filtered} label={`${label} 일정`} />
      ) : (
        <div className={styles.empty}>
          <EmptyState
            title={view === "past" ? "지난 일정이 없어요" : view === "week" ? "이번 주 일정이 없어요" : "다가오는 일정이 없어요"}
            description={view === "week" ? "‘다가오는’에서 다음 일정을 확인해 보세요." : undefined}
          />
        </div>
      )}
    </>
  );
}
