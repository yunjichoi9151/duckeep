import type { Metadata } from "next";
import type React from "react";
import { Badge, List, ListItem } from "@otbon/react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { getGrowth, getStats } from "@/lib/admin-data";
import adminStyles from "../admin.module.css";
import { PeriodPicker } from "./period-picker";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "통계", robots: { index: false, follow: false } };
export const instant = false;

const SOURCE_LABEL: Record<string, string> = { threads: "스레드", instagram: "인스타그램", direct: "직접 들어옴", other: "기타", app: "홈 화면 앱" };

const PAGE_LABEL: Record<string, string> = {
  home: "홈",
  map: "장소 지도",
  post: "게시물",
  series: "시리즈 목록",
  search: "검색",
  saved: "찜 목록",
  tag: "태그",
  other: "기타",
};

const MARKET_LABEL: Record<string, string> = { mercaring: "메루카링", bunjang: "번개장터" };

const PERIODS = [7, 30, 90];

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

/** "2026-12-13" → "12.13" */
const shortDate = (date: string) => date.slice(5).replace("-", ".");

export default async function StatsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const asked = Number((await searchParams).days);
  const period = PERIODS.includes(asked) ? asked : 30;
  const [stats, growth] = await Promise.all([getStats(period), getGrowth(period)]);
  const sourceTotal = stats.sources.reduce((sum, s) => sum + s.count, 0);
  const landingTotal = stats.landings.reduce((sum, l) => sum + l.count, 0);
  const dailyMax = Math.max(1, ...stats.daily.map((d) => d.visits));

  // 기록이 있는 묶음만 카드로 보여 주고, 아직 없는 묶음은 이름만 한 줄로 모은다
  const blocks: { id: string; title: string; note?: string; has: boolean; body: React.ReactNode; wide?: boolean }[] = [
    {
      id: "growth",
      title: "회원과 활동",
      note: `운영자 계정은 빼고 셌어요. 올린 글은 최근 ${stats.days}일`,
      has: true,
      body: (
        <ul className={styles.bars}>
          <FactRow label="회원" value={`${growth.members}명 (최근 ${stats.days}일 +${growth.newMembers})`} />
          <FactRow label="알림 켠 회원" value={`${growth.pushMembers}명 (${percent(growth.pushMembers, growth.members)}%)`} />
          <FactRow label="저장·관심 작품 쓰는 회원" value={`${growth.saverMembers}명 (${percent(growth.saverMembers, growth.members)}%)`} />
          <FactRow label="회원이 올린 일정" value={`${growth.memberSchedules}개`} />
          <FactRow label="실시간 소식·후기" value={`${growth.notes}개`} />
          <FactRow label="굿즈 자랑" value={`${growth.brags}개`} />
        </ul>
      ),
    },
    {
      id: "source",
      title: "어디서 들어왔나요",
      note: stats.sourceBasis === "view" && stats.sources.length ? "아직 방문 기록이 없어 게시물 조회 기준이에요" : undefined,
      has: stats.sources.length > 0,
      body: (
        <ul className={styles.bars}>
          {stats.sources.map((s) => (
            <BarRow key={s.source} label={SOURCE_LABEL[s.source] ?? s.source} count={s.count} total={sourceTotal} />
          ))}
        </ul>
      ),
    },
    {
      id: "landing",
      title: "처음 본 화면",
      has: stats.landings.length > 0,
      body: (
        <ul className={styles.bars}>
          {stats.landings.map((l) => (
            <BarRow key={l.page} label={PAGE_LABEL[l.page] ?? l.page} count={l.count} total={landingTotal} />
          ))}
        </ul>
      ),
    },
    {
      id: "posts",
      title: "게시물별 조회·클릭",
      has: stats.posts.length > 0,
      body: (
        <List aria-label="게시물별 조회·클릭">
          {stats.posts.map((p) => (
            <ListItem
              key={p.id}
              href={`/admin/posts/${p.id}`}
              title={p.title}
              description={p.label}
              end={
                <span className={styles.metric}>
                  조회 {p.views} · 클릭 {p.clicks}
                  {p.views ? ` (${percent(p.clicks, p.views)}%)` : ""}
                </span>
              }
            />
          ))}
        </List>
      ),
    },
    {
      id: "items",
      title: "많이 누른 링크",
      has: stats.items.length > 0,
      body: (
        <List aria-label="많이 누른 링크">
          {stats.items.map((i) => (
            <ListItem key={i.id} title={i.title} description={i.postTitle} end={<span className={styles.metric}>{i.clicks}회</span>} />
          ))}
        </List>
      ),
    },
    {
      id: "schedules",
      title: "일정별 조회·저장·캘린더",
      has: stats.schedules.length > 0,
      body: (
        <List aria-label="일정별 조회·저장·캘린더">
          {stats.schedules.map((sc) => (
            <ListItem
              key={sc.id}
              href={`/admin/schedules/${sc.id}`}
              title={sc.title}
              end={
                <span className={styles.metric}>
                  조회 {sc.views} · 저장 {sc.saves} · 캘린더 {sc.calendars}
                </span>
              }
            />
          ))}
        </List>
      ),
    },
    {
      id: "favorites",
      title: "최애별 즐겨찾기",
      note: "즐겨찾기를 누른 횟수(푼 것은 빼지 않아요)",
      has: stats.favorites.length > 0,
      body: (
        <ul className={styles.bars}>
          {stats.favorites.map((f) => (
            <BarRow key={f.name} label={`#${f.name}`} count={f.count} total={stats.totals.favorite} />
          ))}
        </ul>
      ),
    },
    {
      id: "market",
      title: "굿즈 찾아보기 클릭",
      note: "굿즈 자랑의 메루카링·번개장터 버튼을 누른 횟수",
      has: stats.markets.length > 0,
      body: (
        <>
          <ul className={styles.bars}>
            {stats.markets.map((m) => (
              <BarRow key={m.market} label={`${MARKET_LABEL[m.market] ?? m.market} · 자랑 ${m.brags}개`} count={m.count} total={stats.totals.market} />
            ))}
          </ul>
          {stats.marketQueries.length ? (
            <List aria-label="메루카링으로 많이 찾은 단어">
              {stats.marketQueries.map((q) => (
                <ListItem key={q.query} title={q.query} end={<span className={styles.metric}>{q.count}회</span>} />
              ))}
            </List>
          ) : null}
        </>
      ),
    },
    {
      id: "places",
      title: "많이 누른 길찾기",
      has: stats.places.length > 0,
      body: (
        <List aria-label="많이 누른 길찾기">
          {stats.places.map((p) => (
            <ListItem key={p.id} title={p.name} end={<span className={styles.metric}>{p.routes}회</span>} />
          ))}
        </List>
      ),
    },
    {
      id: "search",
      title: "검색어",
      note: "결과가 없던 검색어가 먼저예요. 다음 게시물 주제나 태그의 다른 표기로 쓰기 좋아요",
      has: stats.searches.length > 0,
      body: (
        <List aria-label="검색어">
          {stats.searches.map((s) => (
            <ListItem
              key={s.query}
              title={s.query}
              end={
                <span className={styles.metric}>
                  {s.zero ? <Badge tone="warning">결과 없음</Badge> : null} {s.count}회
                </span>
              }
            />
          ))}
        </List>
      ),
    },
  ];
  const filled = blocks.filter((b) => b.has);
  const empty = blocks.filter((b) => !b.has);

  return (
    <AdminShell title="통계" back={{ href: "/admin", label: "대시보드" }} width="wide">
      <div className={styles.periodRow}>
        <p className={styles.caption}>
          최근 {stats.days}일 · 운영자 방문 제외{!stats.recording ? " · 이 서버는 기록하지 않아요(운영 사이트 기록만 쌓여요)" : ""}
        </p>
        <PeriodPicker days={stats.days} />
      </div>

      <ul className={adminStyles.stats} aria-label="합계">
        {(
          [
            ["visit", "방문"],
            ["view", "게시물 조회"],
            ["click", "링크 클릭"],
            ["route", "길찾기"],
            ["search", "검색"],
            ["save", "저장"],
            ["calendar", "캘린더 추가"],
            ["favorite", "최애 즐겨찾기"],
          ] as const
        ).map(([key, label]) => (
          <li key={key} className={adminStyles.stat}>
            <span className={adminStyles.statValue}>{stats.totals[key]}</span>
            <span className={adminStyles.statLabel}>{label}</span>
          </li>
        ))}
      </ul>

      <section className={styles.card} aria-labelledby="daily-title">
        <div className={styles.cardHead}>
          <h2 id="daily-title" className={styles.cardTitle}>
            날짜별 방문
          </h2>
          <span className={styles.caption}>방문은 브라우저 탭마다 한 번 세요</span>
        </div>
        {stats.totals.visit ? (
          <>
            <ol className={styles.daily}>
              {stats.daily.map((d) => (
                <li key={d.date} className={styles.day} aria-label={`${shortDate(d.date)} 방문 ${d.visits} · 게시물 조회 ${d.views}`}>
                  <span className={styles.dayBar} style={{ height: `${(d.visits / dailyMax) * 100}%` }} title={`${shortDate(d.date)} 방문 ${d.visits}`} />
                </li>
              ))}
            </ol>
            <div className={styles.dailyAxis} aria-hidden="true">
              <span>{shortDate(stats.daily[0].date)}</span>
              <span>가장 많은 날 {dailyMax}</span>
              <span>{shortDate(stats.daily[stats.daily.length - 1].date)}</span>
            </div>
          </>
        ) : (
          <p className={styles.empty}>아직 방문 기록이 없어요.</p>
        )}
      </section>

      <div className={styles.grid}>
        {filled.map((b) => (
          <section key={b.id} className={styles.card} aria-labelledby={`${b.id}-title`}>
            <div className={styles.cardHead}>
              <h2 id={`${b.id}-title`} className={styles.cardTitle}>
                {b.title}
              </h2>
            </div>
            {b.note ? <p className={styles.caption}>{b.note}</p> : null}
            {b.body}
          </section>
        ))}
      </div>

      {empty.length ? <p className={styles.caption}>아직 기록이 없는 항목: {empty.map((b) => b.title).join(" · ")}</p> : null}
    </AdminShell>
  );
}

function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <li className={styles.barRow}>
      <span className={styles.barLabel}>{label}</span>
      <span className={styles.factValue}>{value}</span>
    </li>
  );
}

function BarRow({ label, count, total }: { label: string; count: number; total: number }) {
  const pct = percent(count, total);
  return (
    <li className={styles.barRow}>
      <span className={styles.barLabel}>{label}</span>
      <span className={styles.barTrack} aria-hidden="true">
        <span className={styles.barFill} style={{ width: `${pct}%` }} />
      </span>
      <span className={styles.barValue}>
        {count} ({pct}%)
      </span>
    </li>
  );
}
