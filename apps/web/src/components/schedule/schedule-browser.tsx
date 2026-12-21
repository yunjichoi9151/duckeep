"use client";

// 일정 페이지: 주간 날짜 줄(넓은 화면은 월 달력) → 종류·관심 작품 → 고른 날 열려 있는 일정.
// 날짜를 고르면 그날 열려 있는 일정(진행 중 포함)을 보여 준다. 처음엔 오늘. 지난 일정은 맨 아래에서 따로 연다.
// 고른 날 목록은 세 묶음: 새로 열려요(그날 시작) · 곧 끝나요(7일 안에 끝남) · 계속 진행 중(접어 둔다).
// 몇 주씩 이어지는 행사가 매일 같은 자리에 쌓여 스크롤이 길어지던 것을, 그날 달라진 것만 먼저 보이게 했다.
import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button as AriaButton } from "react-aria-components";
import { Button, EmptyState, IconButton, Menu, SegmentedControl, Select } from "@otbon/react";
import { addDays, compareSchedules, scheduleKindGroup, scheduleLastDay, scheduleStatus, SCHEDULE_KIND_LABEL, toSeoulDate, weekOf, type ScheduleKind } from "@duckeep/shared";
import type { ScheduleCard } from "@/lib/content";
import { favoriteTags } from "@/lib/saved";
import { useSeoulToday } from "@/lib/use-seoul-today";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, MapPinIcon } from "@/components/icons";
import { TextFilter } from "@/components/text-filter";
import { matchesFavorites } from "./match";
import { ScheduleRows } from "./schedule-rows";
import styles from "./schedule-browser.module.css";

const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];

const dow = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay();
const md = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8, 10))}일`;
// 날짜가 월까지만 정해진 판매는 날마다 나오지 않고, 그달 목록 위 "날짜 미정" 칸에 모인다
const openOn = (s: ScheduleCard, day: string) => !s.monthOnly && s.startsOn <= day && scheduleLastDay(s.startsOn, s.endsOn, s.kind) >= day;

/** 이 날수 안에 끝나면 "곧 끝나요"(마감 배지가 빨개지는 기준과 같다) */
const ENDING_DAYS = 7;
const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

const SCOPES = [
  { id: "all", label: "전체" },
  { id: "fav", label: "관심 작품" },
] as const;

// 보는 방식: 날짜별(고른 날 열려 있는 일정) | 새로 올라온(공개된 순서. 판매일이 지난 것도 최근에 올라왔으면 넣는다) | 마감 임박(끝나는 날이 가까운 순).
// 주소 ?view=new · ?view=ending으로도 연다
const VIEWS = [
  { id: "date", label: "날짜별" },
  { id: "new", label: "새로 올라온" },
  { id: "ending", label: "마감 임박" },
] as const;
type View = (typeof VIEWS)[number]["id"];
/** 일정이 그 작품 것인지(작품 태그이거나, 그 작품에 속한 캐릭터 태그) */
const inWork = (s: ScheduleCard, w: string) => s.tags.some((t) => t.name === w || t.work === w);

export function ScheduleBrowser({ schedules }: { schedules: ScheduleCard[] }) {
  const today = useSeoulToday();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const asked = params.get("view");
  const view: View = asked === "new" || asked === "ending" ? asked : "date";
  const setView = (v: View) => {
    const next = new URLSearchParams(params.toString());
    if (v === "date") next.delete("view");
    else next.set("view", v);
    const q = next.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  };
  // 작품 거르기(여러 개): 주소 ?tags=원피스,나루토 로도 연다(홈에서 작품 여러 개를 고르고 모아보기를 누르면 여기로 온다)
  const works = (params.get("tags") ?? "").split(",").map((w) => w.trim()).filter(Boolean);
  const setWorks = (list: string[]) => {
    const next = new URLSearchParams(params.toString());
    if (list.length) next.set("tags", list.join(","));
    else next.delete("tags");
    const q = next.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  };
  const favorites = new Set(favoriteTags.useList().map((f) => f.id));
  const [picked, setPicked] = useState<string | null>(null);
  const [month, setMonth] = useState<string | null>(null);
  const [kind, setKind] = useState<ScheduleKind | "all">("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [region, setRegion] = useState<string>("all");
  const [showPast, setShowPast] = useState(false);
  const [showOngoing, setShowOngoing] = useState(false);

  if (!today) return null;
  const day = picked ?? today;
  const week = weekOf(day);
  const days = Array.from({ length: 7 }, (_, i) => addDays(week.start, i));
  const kinds = [...new Set(schedules.map((s) => scheduleKindGroup(s.kind)))];
  // 지역 칩: 일정이 많은 지역부터(서울은 구까지, 그 밖은 시). 지역이 둘 이상일 때만 보인다
  const regionCount = new Map<string, number>();
  for (const s of schedules) if (s.region) regionCount.set(s.region, (regionCount.get(s.region) ?? 0) + 1);
  const regions = [...regionCount.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ko")).map(([r]) => r);

  // 고를 수 있는 작품: 일정에 달린 작품(캐릭터 태그는 그 작품으로) — 지금 열린 일정이 많은 순
  const workCount = new Map<string, number>();
  for (const s of schedules) {
    if (scheduleStatus(s.startsOn, s.endsOn, today, s.kind, s.monthOnly).state === "ended") continue;
    for (const w of new Set(s.tags.flatMap((t) => (t.kind === "work" ? [t.name] : t.work ? [t.work] : [])))) workCount.set(w, (workCount.get(w) ?? 0) + 1);
  }
  const workNames = [...new Set([...workCount.keys(), ...works])].sort((a, b) => (workCount.get(b) ?? 0) - (workCount.get(a) ?? 0) || a.localeCompare(b, "ko"));

  const filtered = schedules
    .filter((s) => !works.length || works.some((w) => inWork(s, w)))
    .filter((s) => kind === "all" || scheduleKindGroup(s.kind) === kind)
    .filter((s) => region === "all" || s.region === region)
    .filter((s) => !onlyFavorites || !favorites.size || matchesFavorites(s.tags, favorites));
  const hasOn = (d: string) => filtered.some((s) => openOn(s, d));
  const list = filtered.filter((s) => openOn(s, day)).sort((a, b) => compareSchedules(a, b, today));
  // 고른 날 기준 묶음. 마감일 없는 판매는 끝나는 날이 없어서 "곧 끝나요"에 넣지 않는다
  const opening = list.filter((s) => s.startsOn === day);
  const ending = list.filter(
    (s) => s.startsOn !== day && !((s.kind === "release" || s.kind === "preorder") && !s.endsOn) && dayDiff(day, scheduleLastDay(s.startsOn, s.endsOn, s.kind)) <= ENDING_DAYS,
  );
  const ongoing = list.filter((s) => !opening.includes(s) && !ending.includes(s));
  // 새로 열리는 것도 곧 끝나는 것도 없으면 진행 중을 펼쳐 둔다(접힌 줄 하나만 남지 않게)
  const ongoingOpen = showOngoing || (!opening.length && !ending.length);
  const past = filtered.filter((s) => scheduleStatus(s.startsOn, s.endsOn, today, s.kind, s.monthOnly).state === "ended").sort((a, b) => compareSchedules(a, b, today));
  // 고른 날이 속한 달의 "날짜 미정" 판매(연도만 정해진 것은 그해 어느 달이든). 이번 달을 볼 때는 지난달까지 날짜가 안 정해진 것도 함께(연기됐을 수 있다)
  const pickedMonth = day.slice(0, 7);
  const undated = filtered
    .filter((s) => s.monthOnly)
    .filter((s) => {
      const from = s.startsOn.slice(0, 7);
      const to = scheduleLastDay(s.startsOn, s.endsOn, s.kind, true).slice(0, 7);
      return (from <= pickedMonth && to >= pickedMonth) || (pickedMonth === today.slice(0, 7) && to < pickedMonth);
    })
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn) || a.title.localeCompare(b.title, "ko"));

  // 새로 올라온: 공개된 순서로, 올라온 날로 묶는다(오늘 · 어제 · 12월 18일). 판매일이 이미 지난 것도 최근에 올라왔으면 신상품이라 넣고, 개수는 자르지 않는다
  const fresh = filtered.filter((s) => s.publishedAt).sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
  const freshGroups: { day: string; items: ScheduleCard[] }[] = [];
  for (const s of fresh) {
    const d = toSeoulDate(s.publishedAt!);
    const g = freshGroups[freshGroups.length - 1];
    if (g && g.day === d) g.items.push(s);
    else freshGroups.push({ day: d, items: [s] });
  }
  // 마감 임박: 지금 열려 있고(시작 전 포함) 끝나는 날이 정해진 일정을 끝나는 날 순으로, 남은 날로 묶는다(오늘 · 내일 · D-n).
  // 마감일 없는 판매·날짜 미정은 뺀다. 30일 안에 끝나는 것까지
  const endingSoon = filtered
    .filter((s) => !s.monthOnly && !((s.kind === "release" || s.kind === "preorder") && !s.endsOn))
    .filter((s) => scheduleStatus(s.startsOn, s.endsOn, today, s.kind, s.monthOnly).state !== "ended")
    .map((s) => ({ s, last: scheduleLastDay(s.startsOn, s.endsOn, s.kind) }))
    .filter((x) => x.last >= today && dayDiff(today, x.last) <= 30)
    .sort((a, b) => a.last.localeCompare(b.last) || compareSchedules(a.s, b.s, today));
  const endingGroups: { left: number; items: ScheduleCard[] }[] = [];
  for (const x of endingSoon) {
    const left = dayDiff(today, x.last);
    const g = endingGroups[endingGroups.length - 1];
    if (g && g.left === left) g.items.push(x.s);
    else endingGroups.push({ left, items: [x.s] });
  }
  const endingLabel = (left: number) => (left === 0 ? "오늘 마감" : left === 1 ? "내일 마감" : `D-${left} · ${md(addDays(today, left))} 마감`);

  const uploadedLabel = (d: string) => (d === today ? "오늘 올라왔어요" : d === addDays(today, -1) ? "어제 올라왔어요" : `${md(d)} (${WEEKDAY[dow(d)]}) 올라왔어요`);

  const pick = (d: string) => {
    // 새로 올라온·마감 임박을 보다가 (넓은 화면 달력에서) 날짜를 누르면 그날 일정으로
    if (view !== "date") setView("date");
    setPicked(d);
    setMonth(d.slice(0, 7));
  };
  const shiftWeek = (n: number) => pick(addDays(week.start, n * 7) <= today && today <= addDays(week.start, n * 7 + 6) ? today : addDays(week.start, n * 7));

  // 넓은 화면의 월 달력
  const shownMonth = month ?? day.slice(0, 7);
  const first = `${shownMonth}-01`;
  const lead = (dow(first) + 6) % 7; // 월요일 시작
  const lastDate = new Date(Date.UTC(Number(shownMonth.slice(0, 4)), Number(shownMonth.slice(5, 7)), 0)).getUTCDate();
  const monthDays = Array.from({ length: lastDate }, (_, i) => `${shownMonth}-${String(i + 1).padStart(2, "0")}`);
  const shiftMonth = (n: number) => {
    const d = new Date(Date.UTC(Number(shownMonth.slice(0, 4)), Number(shownMonth.slice(5, 7)) - 1 + n, 1));
    setMonth(d.toISOString().slice(0, 7));
  };

  const dayButton = (d: string, compact: boolean) => {
    const on = d === day;
    const label = `${md(d)} ${WEEKDAY[dow(d)]}요일${d === today ? ", 오늘" : ""}${hasOn(d) ? ", 일정 있음" : ""}`;
    return (
      <button
        key={d}
        type="button"
        className={[compact ? styles.calDay : styles.day, on ? styles.on : "", d >= week.start && d <= week.end && compact ? styles.inWeek : ""].join(" ")}
        aria-pressed={on}
        aria-label={label}
        onClick={() => pick(d)}
      >
        {compact ? null : <span className={styles.dayName}>{WEEKDAY[dow(d)]}</span>}
        <span className={styles.dayNum}>{Number(d.slice(8, 10))}</span>
        <span className={hasOn(d) ? styles.dot : styles.noDot} />
      </button>
    );
  };

  // 거르기: 종류는 셋 중 하나라 SegmentedControl, 지역은 많아서 묶음이 있는 Select(온라인 · 서울 · 그 밖, 일정 많은 순)
  const kindItems = [{ id: "all", label: "전체" }, ...kinds.map((k) => ({ id: k, label: SCHEDULE_KIND_LABEL[k] }))];
  const regionLabel = (r: string) => `${r} · ${regionCount.get(r)}`;
  const seoul = regions.filter((r) => r.startsWith("서울 "));
  const others = regions.filter((r) => r !== "온라인" && !r.startsWith("서울 "));
  const regionOptions = [
    { value: "all", label: "모든 지역" },
    ...(regions.includes("온라인") ? [{ value: "온라인", label: regionLabel("온라인") }] : []),
    ...(seoul.length ? [{ section: "서울", options: seoul.map((r) => ({ value: r, label: regionLabel(r) })) }] : []),
    ...(others.length ? [{ section: seoul.length ? "그 밖 지역" : "지역", options: others.map((r) => ({ value: r, label: regionLabel(r) })) }] : []),
  ];
  const hasFilters = kinds.length > 1 || regions.length > 1 || workNames.length > 0;
  // 작품 고르기(여러 개): 칩을 누르면 목록이 열리고 여러 개를 켜고 끈다. 다 끄면 전체
  const workMenu = workNames.length ? (
    <Menu
      label="작품"
      title="작품 고르기 (여러 개)"
      items={[
        ...(works.length ? [{ id: "clear-section", items: [{ id: "@clear", label: "전체 보기 (고른 작품 지우기)" }] }] : []),
        { id: "works", items: workNames.map((w) => ({ id: w, label: workCount.get(w) ? `${w} · ${workCount.get(w)}` : w })) },
      ]}
      selectionMode="multiple"
      selectedKeys={works}
      onSelectionChange={(keys) => {
        const list = [...keys].map(String);
        setWorks(list.includes("@clear") ? [] : list);
      }}
      trigger={
        <AriaButton className={`${styles.chip} ${styles.regionChip} ${works.length ? styles.chipOn : ""}`}>
          {works.length === 0 ? "작품" : works.length === 1 ? works[0] : `${works[0]} 외 ${works.length - 1}`}
          <ChevronDownIcon />
        </AriaButton>
      }
    />
  ) : null;
  // 전체 | 관심 작품: 아래 목록 전체(날짜 미정 칸 + 고른 날)에 걸리므로 맨 위 제목 줄 오른쪽에 둔다
  const scopeFilter = favorites.size ? (
    <TextFilter label="보여 줄 일정" options={SCOPES} value={onlyFavorites ? "fav" : "all"} onChange={(v) => setOnlyFavorites(v === "fav")} />
  ) : null;
  const filters = (wide: boolean) => (
    <>
      {workMenu ? (
        <div className={styles.filterField}>
          {wide ? (
            <span className={styles.filterLabel} aria-hidden="true">
              작품
            </span>
          ) : null}
          {workMenu}
        </div>
      ) : null}
      {kinds.length > 1 ? (
        <div className={styles.filterField}>
          {wide ? (
            <span className={styles.filterLabel} aria-hidden="true">
              종류
            </span>
          ) : null}
          <SegmentedControl
            label="종류"
            items={kindItems}
            value={kind}
            onChange={(v) => setKind(v as ScheduleKind | "all")}
            size="sm"
            isFitContent={!wide}
          />
        </div>
      ) : null}
      {regions.length > 1 ? (
        <Select
          label="지역"
          isLabelHidden={!wide}
          options={regionOptions}
          value={region}
          onChange={(v) => setRegion(v ?? "all")}
          className={styles.regionSelect}
        />
      ) : null}
    </>
  );

  // 폰: 한 줄 칩. 맨 앞 "지역" 칩을 누르면 지역 목록(바텀시트), 그 뒤로 종류 칩(전체·행사·판매·애니·기타)
  const regionMenuItems = [
    { id: "main", items: [{ id: "all", label: "모든 지역" }, ...(regions.includes("온라인") ? [{ id: "온라인", label: regionLabel("온라인") }] : [])] },
    ...(seoul.length ? [{ id: "seoul", title: "서울", items: seoul.map((r) => ({ id: r, label: regionLabel(r) })) }] : []),
    ...(others.length ? [{ id: "others", title: seoul.length ? "그 밖 지역" : "지역", items: others.map((r) => ({ id: r, label: regionLabel(r) })) }] : []),
  ];
  const chipFilters = (
    <div className={styles.chipBar} role="group" aria-label="일정 거르기">
      {workMenu}
      {workMenu && (regions.length > 1 || kinds.length > 1) ? <span className={styles.chipDivider} aria-hidden="true" /> : null}
      {regions.length > 1 ? (
        <Menu
          label="지역"
          title="지역"
          items={regionMenuItems}
          selectionMode="single"
          selectedKeys={[region]}
          onSelectionChange={(keys) => setRegion([...keys][0] ?? "all")}
          trigger={
            <AriaButton className={`${styles.chip} ${styles.regionChip} ${region !== "all" ? styles.chipOn : ""}`}>
              <MapPinIcon />
              {region === "all" ? "지역" : region}
              <ChevronDownIcon />
            </AriaButton>
          }
        />
      ) : null}
      {kinds.length > 1 ? (
        <>
          {regions.length > 1 ? <span className={styles.chipDivider} aria-hidden="true" /> : null}
          {kindItems.map((k) => (
            <button
              key={k.id}
              type="button"
              className={`${styles.chip} ${kind === k.id ? styles.chipOn : ""}`}
              aria-pressed={kind === k.id}
              onClick={() => setKind(k.id as ScheduleKind | "all")}
            >
              {k.label}
            </button>
          ))}
        </>
      ) : null}
    </div>
  );
  const viewSwitch = (
    <div className={styles.viewSwitch} role="radiogroup" aria-label="보는 방식">
      {VIEWS.map((v) => (
        <button key={v.id} type="button" role="radio" aria-checked={view === v.id} className={styles.viewOption} onClick={() => setView(v.id)}>
          {v.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className={styles.layout}>
      <aside className={styles.aside}>
        <div className={styles.calendar}>
          <div className={styles.calHead}>
            <b>
              {shownMonth.slice(0, 4)}년 {Number(shownMonth.slice(5, 7))}월
            </b>
            <span>
              <IconButton size="sm" variant="ghost" icon={<ChevronLeftIcon />} accessibilityLabel="지난달" onPress={() => shiftMonth(-1)} />
              <IconButton size="sm" variant="ghost" icon={<ChevronRightIcon />} accessibilityLabel="다음 달" onPress={() => shiftMonth(1)} />
            </span>
          </div>
          <div className={styles.calGrid}>
            {["월", "화", "수", "목", "금", "토", "일"].map((w) => (
              <span key={w} className={styles.calWeekday}>
                {w}
              </span>
            ))}
            {Array.from({ length: lead }, (_, i) => (
              <span key={`b${i}`} />
            ))}
            {monthDays.map((d) => dayButton(d, true))}
          </div>
        </div>
        {hasFilters ? <div className={styles.asideFilters}>{filters(true)}</div> : null}
      </aside>

      <div className={styles.content}>
        {viewSwitch}
        {view === "ending" ? (
          <>
            {hasFilters ? <div className={styles.mobileFilters}>{chipFilters}</div> : null}
            <section aria-labelledby="ending-title" className={styles.dayList}>
              <div className={styles.dayHead}>
                <h3 id="ending-title" className={styles.dayTitle}>
                  곧 끝나는 일정<span className={styles.count}>{endingSoon.length ? ` ${endingSoon.length}개` : ""}</span>
                </h3>
                {scopeFilter}
              </div>
              {endingGroups.length ? (
                endingGroups.map((g) => (
                  <div key={g.left} className={styles.group}>
                    <h4 className={styles.groupTitle}>
                      {endingLabel(g.left)}
                      <span>{g.items.length}개</span>
                    </h4>
                    <ScheduleRows items={g.items} compact />
                  </div>
                ))
              ) : (
                <EmptyState title="30일 안에 끝나는 일정이 없어요" description="고른 조건을 바꿔 보거나, 아는 일정을 올려 주세요." />
              )}
            </section>
          </>
        ) : view === "new" ? (
          <>
            {hasFilters ? <div className={styles.mobileFilters}>{chipFilters}</div> : null}
            <section aria-labelledby="fresh-title" className={styles.dayList}>
              <div className={styles.dayHead}>
                <h3 id="fresh-title" className={styles.dayTitle}>
                  새로 올라온 일정<span className={styles.count}>{fresh.length ? ` ${fresh.length}개` : ""}</span>
                </h3>
                {scopeFilter}
              </div>
              {freshGroups.length ? (
                freshGroups.map((g) => (
                  <div key={g.day} className={styles.group}>
                    <h4 className={styles.groupTitle}>
                      {uploadedLabel(g.day)}
                      <span>{g.items.length}개</span>
                    </h4>
                    <ScheduleRows items={g.items} compact />
                  </div>
                ))
              ) : (
                <EmptyState title="새로 올라온 일정이 없어요" description="고른 조건을 바꿔 보거나, 아는 일정을 올려 주세요." />
              )}
            </section>
          </>
        ) : (
          <>
        <div className={styles.weekHead}>
          <h2 className={styles.weekTitle}>
            {md(week.start)} – {week.start.slice(5, 7) === week.end.slice(5, 7) ? `${Number(week.end.slice(8, 10))}일` : md(week.end)}
          </h2>
          <span className={styles.weekNav}>
            <IconButton size="sm" variant="outline" icon={<ChevronLeftIcon />} accessibilityLabel="지난주" onPress={() => shiftWeek(-1)} />
            <IconButton size="sm" variant="outline" icon={<ChevronRightIcon />} accessibilityLabel="다음 주" onPress={() => shiftWeek(1)} />
          </span>
        </div>
        <div className={styles.week} role="group" aria-label="날짜 고르기">
          {days.map((d) => dayButton(d, false))}
        </div>
        {hasFilters ? <div className={styles.mobileFilters}>{chipFilters}</div> : null}

        {undated.length ? (
          <section aria-labelledby="undated-title" className={styles.dayList}>
            <div className={styles.dayHead}>
              <h3 id="undated-title" className={styles.dayTitle}>
                {/* 이달만 정해진 것과 연도만 정해진 것이 섞이고(줄마다 "12월 중"·"2026년 중"이 붙는다), 판매 말고 다른 종류도 있다 */}
                날짜 미정<span className={styles.count}>{` ${undated.length}개`}</span>
              </h3>
              {scopeFilter}
            </div>
            <ScheduleRows items={undated} compact />
          </section>
        ) : null}

        <section aria-labelledby="day-title" className={styles.dayList}>
          {/* 날짜 미정 칸이 없을 때는 날짜 제목 줄 오른쪽에 전체 | 관심 작품(관심 작품이 있을 때만). 관심 작품 바꾸기는 내 정보에서 */}
          <div className={styles.dayHead}>
            <h3 id="day-title" className={styles.dayTitle}>
              {day === today ? "오늘 · " : ""}
              {md(day)} ({WEEKDAY[dow(day)]})<span className={styles.count}>{list.length ? ` 일정 ${list.length}개` : ""}</span>
            </h3>
            {undated.length ? null : scopeFilter}
          </div>
          {list.length ? (
            <>
              {opening.length ? (
                <div className={styles.group}>
                  <h4 className={styles.groupTitle}>
                    {day === today ? "오늘" : "이날"} 새로 열려요<span>{opening.length}개</span>
                  </h4>
                  <ScheduleRows items={opening} compact />
                </div>
              ) : null}
              {ending.length ? (
                <div className={styles.group}>
                  <h4 className={styles.groupTitle}>
                    곧 끝나요<span>{ending.length}개</span>
                  </h4>
                  <ScheduleRows items={ending} compact />
                </div>
              ) : null}
              {ongoing.length ? (
                <div className={styles.group}>
                  {ongoingOpen && !showOngoing ? (
                    <h4 className={styles.groupTitle}>
                      계속 진행 중<span>{ongoing.length}개</span>
                    </h4>
                  ) : (
                    <button type="button" className={styles.groupToggle} aria-expanded={showOngoing} onClick={() => setShowOngoing((v) => !v)}>
                      <span>계속 진행 중 {ongoing.length}개</span>
                      <ChevronDownIcon />
                    </button>
                  )}
                  {ongoingOpen ? <ScheduleRows items={ongoing} compact /> : null}
                </div>
              ) : null}
            </>
          ) : (
            <EmptyState title="이 날은 열려 있는 일정이 없어요" description="다른 날짜를 골라 보거나, 아는 일정을 올려 주세요." />
          )}
        </section>

        <div className={styles.pastToggle}>
          <Button variant="ghost" size="sm" onPress={() => setShowPast((v) => !v)}>
            {showPast ? "지난 일정 접기" : `지난 일정 보기 (${past.length})`}
          </Button>
        </div>
        {showPast && past.length ? <ScheduleRows items={past} compact /> : null}
          </>
        )}
      </div>
    </div>
  );
}
