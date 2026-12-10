import type { Metadata } from "next";
import { Badge, EmptyState, List, ListItem } from "@otbon/react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { getStats } from "@/lib/admin-data";
import adminStyles from "../admin.module.css";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "통계", robots: { index: false, follow: false } };
export const instant = false;

const SOURCE_LABEL: Record<string, string> = { threads: "스레드", instagram: "인스타그램", direct: "직접 들어옴", other: "기타" };

export default async function StatsPage() {
  await requireAdmin();
  const stats = await getStats(30);
  const totalViews = stats.totals.view;

  return (
    <AdminShell title="통계" back={{ href: "/admin", label: "관리" }}>
      {!stats.recording ? (
        <p className={styles.warn} role="note">
          지금은 기록이 쌓이지 않고 있어요. <code>.env.local</code>에 <code>SUPABASE_SECRET_KEY</code>를 넣고 개발 서버를 다시 켜 주세요
          (docs/setup.md 참고).
        </p>
      ) : null}
      <p className={styles.caption}>최근 {stats.days}일</p>

      <ul className={adminStyles.stats} aria-label="합계">
        <li className={adminStyles.stat}>
          <span className={adminStyles.statValue}>{stats.totals.view}</span>
          <span className={adminStyles.statLabel}>게시물 방문</span>
        </li>
        <li className={adminStyles.stat}>
          <span className={adminStyles.statValue}>{stats.totals.click}</span>
          <span className={adminStyles.statLabel}>링크 클릭</span>
        </li>
        <li className={adminStyles.stat}>
          <span className={adminStyles.statValue}>{stats.totals.search}</span>
          <span className={adminStyles.statLabel}>검색</span>
        </li>
      </ul>

      <section className={styles.section} aria-labelledby="source-title">
        <h2 id="source-title" className={adminStyles.sectionTitle}>
          어디서 들어왔나요
        </h2>
        {stats.sources.length ? (
          <ul className={styles.bars}>
            {stats.sources.map((s) => {
              const pct = totalViews ? Math.round((s.count / totalViews) * 100) : 0;
              return (
                <li key={s.source} className={styles.barRow}>
                  <span className={styles.barLabel}>{SOURCE_LABEL[s.source] ?? s.source}</span>
                  <span className={styles.barTrack} aria-hidden="true">
                    <span className={styles.barFill} style={{ width: `${pct}%` }} />
                  </span>
                  <span className={styles.barValue}>
                    {s.count} ({pct}%)
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className={styles.empty}>아직 기록이 없어요.</p>
        )}
      </section>

      <section className={styles.section} aria-labelledby="posts-title">
        <h2 id="posts-title" className={adminStyles.sectionTitle}>
          게시물별 방문·클릭
        </h2>
        {stats.posts.length ? (
          <List aria-label="게시물별 방문·클릭">
            {stats.posts.map((p) => (
              <ListItem
                key={p.id}
                href={`/admin/posts/${p.id}`}
                title={p.title}
                description={p.label}
                end={<span className={styles.metric}>방문 {p.views} · 클릭 {p.clicks}</span>}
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
