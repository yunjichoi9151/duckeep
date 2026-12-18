import type { Metadata } from "next";
import { Badge, EmptyState, List, ListItem } from "@otbon/react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { getStats } from "@/lib/admin-data";
import adminStyles from "../admin.module.css";
import { PeriodPicker } from "./period-picker";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "통계", robots: { index: false, follow: false } };
export const instant = false;

const SOURCE_LABEL: Record<string, string> = { threads: "스레드", instagram: "인스타그램", direct: "직접 들어옴", other: "기타" };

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
  const stats = await getStats(PERIODS.includes(asked) ? asked : 30);
  const sourceTotal = stats.sources.reduce((sum, s) => sum + s.count, 0);
  const landingTotal = stats.landings.reduce((sum, l) => sum + l.count, 0);
  const dailyMax = Math.max(1, ...stats.daily.map((d) => d.visits));

  return (
    <AdminShell title="통계" back={{ href: "/admin", label: "대시보드" }} width="wide">
      {!stats.recording ? (
        <p className={styles.warn} role="note">
          이 서버에서는 기록을 남기지 않아요. 실제 사이트(운영 배포)에서만 기록하고, 개발 서버·미리보기 배포·로그인한 운영자의 방문은 세지 않아요.
        </p>
      ) : null}
      <div className={styles.periodRow}>
        <p className={styles.caption}>최근 {stats.days}일 · 운영자 방문 제외</p>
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
      <p className={styles.caption}>
        방문은 브라우저 탭마다 한 번 세요. 같은 사람이 다른 날이나 다른 탭으로 다시 오면 또 세므로 &lsquo;방문한 사람 수&rsquo;보다 조금 많아요.
      </p>

      <section className={styles.section} aria-labelledby="daily-title">
        <h2 id="daily-title" className={adminStyles.sectionTitle}>
          날짜별 방문
        </h2>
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
          <p className={styles.empty}>방문 기록은 2026년 12월 13일 업데이트부터 쌓여요.</p>
        )}
      </section>

      <section className={styles.section} aria-labelledby="source-title">
        <h2 id="source-title" className={adminStyles.sectionTitle}>
          어디서 들어왔나요
        </h2>
        {stats.sourceBasis === "view" && stats.sources.length ? (
          <p className={styles.caption}>아직 방문 기록이 없어 게시물 조회 기준으로 보여 줘요.</p>
        ) : null}
        {stats.sources.length ? (
          <ul className={styles.bars}>
            {stats.sources.map((s) => (
              <BarRow key={s.source} label={SOURCE_LABEL[s.source] ?? s.source} count={s.count} total={sourceTotal} />
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>아직 기록이 없어요.</p>
        )}
      </section>

      <section className={styles.section} aria-labelledby="landing-title">
        <h2 id="landing-title" className={adminStyles.sectionTitle}>
          처음 본 화면
        </h2>
        {stats.landings.length ? (
          <ul className={styles.bars}>
            {stats.landings.map((l) => (
              <BarRow key={l.page} label={PAGE_LABEL[l.page] ?? l.page} count={l.count} total={landingTotal} />
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>아직 기록이 없어요.</p>
        )}
      </section>

      <section className={styles.section} aria-labelledby="posts-title">
        <h2 id="posts-title" className={adminStyles.sectionTitle}>
          게시물별 조회·클릭
        </h2>
        {stats.posts.length ? (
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
        ) : (
          <p className={styles.empty}>아직 기록이 없어요.</p>
        )}
      </section>

      <section className={styles.section} aria-labelledby="items-title">
        <h2 id="items-title" className={adminStyles.sectionTitle}>
          많이 누른 링크
        </h2>
        {stats.items.length ? (
          <List aria-label="많이 누른 링크">
            {stats.items.map((i) => (
              <ListItem key={i.id} title={i.title} description={i.postTitle} end={<span className={styles.metric}>{i.clicks}회</span>} />
            ))}
          </List>
        ) : (
          <p className={styles.empty}>아직 기록이 없어요.</p>
        )}
      </section>

      <section className={styles.section} aria-labelledby="schedules-title">
        <h2 id="schedules-title" className={adminStyles.sectionTitle}>
          일정별 조회·저장·캘린더
        </h2>
        {stats.schedules.length ? (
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
        ) : (
          <p className={styles.empty}>아직 기록이 없어요.</p>
        )}
      </section>

      <section className={styles.section} aria-labelledby="favorites-title">
        <h2 id="favorites-title" className={adminStyles.sectionTitle}>
          최애별 즐겨찾기
        </h2>
        <p className={styles.caption}>즐겨찾기를 누른 횟수예요(푼 것은 빼지 않아요). 어느 팬덤의 일정을 더 챙길지 정할 때 봐요.</p>
        {stats.favorites.length ? (
          <ul className={styles.bars}>
            {stats.favorites.map((f) => (
              <BarRow key={f.name} label={`#${f.name}`} count={f.count} total={stats.totals.favorite} />
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>아직 기록이 없어요.</p>
        )}
      </section>

      <section className={styles.section} aria-labelledby="market-title">
        <h2 id="market-title" className={adminStyles.sectionTitle}>
          굿즈 찾아보기 클릭
        </h2>
        <p className={styles.caption}>굿즈 자랑의 ‘이 굿즈 찾아보기’에서 메루카링·번개장터 버튼을 누른 횟수예요. 메루카링 등과 이야기할 때 근거로 써요.</p>
        {stats.markets.length ? (
          <>
            <ul className={styles.bars}>
              {stats.markets.map((m) => (
                <BarRow key={m.market} label={`${MARKET_LABEL[m.market] ?? m.market} · 굿즈 자랑 ${m.brags}개에서`} count={m.count} total={stats.totals.market} />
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
        ) : (
          <p className={styles.empty}>아직 기록이 없어요.</p>
        )}
      </section>

      <section className={styles.section} aria-labelledby="places-title">
        <h2 id="places-title" className={adminStyles.sectionTitle}>
          많이 누른 길찾기
        </h2>
        {stats.places.length ? (
          <List aria-label="많이 누른 길찾기">
            {stats.places.map((p) => (
              <ListItem key={p.id} title={p.name} end={<span className={styles.metric}>{p.routes}회</span>} />
            ))}
          </List>
        ) : (
          <p className={styles.empty}>아직 기록이 없어요.</p>
        )}
      </section>

      <section className={styles.section} aria-labelledby="search-title">
        <h2 id="search-title" className={adminStyles.sectionTitle}>
          검색어
        </h2>
        <p className={styles.caption}>결과가 없던 검색어를 먼저 보여 줘요. 다음 게시물 주제나 태그의 다른 표기로 쓰기 좋아요.</p>
        {stats.searches.length ? (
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
        ) : (
          <EmptyState title="아직 검색 기록이 없어요" />
        )}
      </section>
    </AdminShell>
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
