import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@otbon/react";
import { formatDay } from "@duckeep/shared";
import { AdminShell } from "@/components/admin/admin-shell";
import { ChevronRightIcon, PlusIcon } from "@/components/icons";
import { requireAdmin } from "@/lib/admin";
import { AI_FAIL_LABEL, getAiAlert, getAiCredit } from "@/lib/ai-status";
import { resumeAiAction } from "./actions";
import { countNewInquiries, countPostsByStatus, getStats, getTodo } from "@/lib/admin-data";
import { createOperatorClient } from "@/lib/supabase/server";
import { STATUS_LABEL } from "./posts/status";
import styles from "./dashboard.module.css";

export const metadata: Metadata = { title: "관리", robots: { index: false, follow: false } };

// 운영자마다 내용이 달라 미리 만들어 둘 수 없는 화면이다. 요청 때마다 서버에서 그린다.
export const instant = false;

// 대시보드(shadcn 대시보드 예시 실측: 숫자 카드 → 큰 그래프 카드 → 표·목록 카드)
//   1줄: 최근 7일 방문·게시물 조회·링크 클릭(지난 7일과 비교) + 처리할 일
//   2줄: 최근 14일 방문 막대 그래프 | 할 일
//   3줄: 많이 본 게시물 | 찾았는데 없던 검색어 | 콘텐츠 현황

/** 지난 기간 대비 증감(%). 지난 기간이 0이면 비교하지 않는다 */
function delta(now: number, before: number): number | null {
  if (before <= 0) return null;
  return Math.round(((now - before) / before) * 100);
}

/** "2026-12-13" → "12.13" */
const shortDate = (date: string) => date.slice(5).replace("-", ".");

export default async function AdminHome() {
  await requireAdmin();
  const supabase = await createOperatorClient();

  const count = async (table: "posts" | "places" | "map_lists" | "schedules") => {
    const { count } = await supabase.from(table).select("id", { count: "exact", head: true });
    return count ?? 0;
  };
  const [week, fortnight, byStatus, places, lists, schedules, newInquiries, reports, todo, aiAlert, aiCredit] = await Promise.all([
    getStats(7),
    getStats(14),
    countPostsByStatus(),
    count("places"),
    count("map_lists"),
    count("schedules"),
    countNewInquiries(),
    supabase.from("reports").select("id", { count: "exact", head: true }).is("resolved_at", null),
    getTodo(),
    getAiAlert(),
    getAiCredit(),
  ]);
  const openReports = reports.count ?? 0;
  const prev = (key: "visit" | "view" | "click") => fortnight.totals[key] - week.totals[key];
  const kpis = [
    { label: "방문", value: week.totals.visit, before: prev("visit") },
    { label: "게시물 조회", value: week.totals.view, before: prev("view") },
    { label: "링크 클릭", value: week.totals.click, before: prev("click") },
  ].map((k) => ({ ...k, change: delta(k.value, k.before) }));

  const tasks = [
    { label: "새 문의", count: newInquiries, href: "/admin/inquiries" },
    { label: "처리 안 한 신고", count: openReports, href: "/admin/reports" },
    { label: "작품 추가 요청", count: todo.workRequests.length, href: "/admin/tags#work-requests" },
    { label: "장소 등록이 필요한 일정", count: todo.needsPlace.length, href: todo.needsPlace[0] ? `/admin/schedules/${todo.needsPlace[0].id}` : "/admin/schedules" },
    { label: "끊긴 링크", count: todo.brokenCount, href: "/admin/links" },
    { label: "가격 확인 30일 지남", count: todo.staleCount, href: todo.stalePrices[0] ? `/admin/posts/${todo.stalePrices[0].postId}` : "/admin/posts" },
  ];
  const taskTotal = tasks.reduce((sum, t) => sum + t.count, 0);

  const daily = fortnight.daily;
  const dailyMax = Math.max(1, ...daily.map((d) => d.visits));
  const topPosts = [...week.posts].sort((a, b) => b.views - a.views).slice(0, 5);

  return (
    <AdminShell
      title="대시보드"
      width="wide"
      end={
        <>
          <Button href="/admin/schedules/new" variant="outline" size="sm" iconStart={<PlusIcon />}>
            일정
          </Button>
          <Button href="/admin/posts/new" size="sm" iconStart={<PlusIcon />}>
            게시물
          </Button>
        </>
      }
    >
      {aiAlert ? (
        <div className={styles.alert} role="alert">
          <div className={styles.alertText}>
            <strong>{aiAlert.paused ? "AI 기능을 잠시 멈췄어요" : "AI 기능이 멈췄다가 다시 켜졌어요"}</strong>
            <span>
              {AI_FAIL_LABEL[aiAlert.reason]} ·{" "}
              {new Date(aiAlert.failedAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}
              . Anthropic Console에서 {aiAlert.reason === "key" ? "API 키" : "잔액과 한도"}를 확인해 주세요.
            </span>
          </div>
          <form action={resumeAiAction}>
            <Button type="submit" size="sm" variant="outline">
              {aiAlert.paused ? "지금 다시 켜기" : "알림 지우기"}
            </Button>
          </form>
        </div>
      ) : null}

      {aiCredit.credit != null && aiCredit.low ? (
        <div className={styles.alert} role="alert">
          <div className={styles.alertText}>
            <strong>AI 크레딧이 얼마 안 남았어요</strong>
            <span>
              약 ${aiCredit.remaining.toFixed(2)} 남았어요(적어 둔 ${aiCredit.credit.toFixed(2)} 기준 추정). Anthropic Console에서 충전한 뒤 새 잔액을 적어 주세요.
            </span>
          </div>
          <Button href="/admin/settings#ai" size="sm" variant="outline">
            잔액 적기
          </Button>
        </div>
      ) : null}

      {!week.recording ? (
        <p className={styles.note} role="note">
          이 서버에서는 방문 기록을 남기지 않아요(운영 배포에서만 기록). 아래 숫자는 지금까지 쌓인 기록이에요.
        </p>
      ) : null}

      <ul className={styles.kpis} aria-label="최근 7일">
        {kpis.map((k) => (
          <li key={k.label} className={styles.card}>
            <div className={styles.kpiHead}>
              <span className={styles.kpiLabel}>{k.label}</span>
              {k.change !== null ? (
                <span className={`${styles.delta} ${k.change < 0 ? styles.down : ""}`}>
                  {k.change > 0 ? "+" : ""}
                  {k.change}%
                </span>
              ) : null}
            </div>
            <span className={styles.kpiValue}>{k.value.toLocaleString("ko-KR")}</span>
            <span className={styles.kpiSub}>최근 7일 · 그 전 7일 {k.before.toLocaleString("ko-KR")}</span>
          </li>
        ))}
        <li className={`${styles.card} ${taskTotal ? styles.attention : ""}`}>
          <div className={styles.kpiHead}>
            <span className={styles.kpiLabel}>처리할 일</span>
          </div>
          <span className={styles.kpiValue}>{taskTotal}</span>
          <span className={styles.kpiSub}>
            문의 {newInquiries} · 신고 {openReports} · 링크 {todo.brokenCount}
          </span>
        </li>
      </ul>

      <div className={styles.rowMain}>
        <section className={styles.card} aria-labelledby="chart-title">
          <div className={styles.cardHead}>
            <div>
              <h2 id="chart-title" className={styles.cardTitle}>
                방문
              </h2>
              <p className={styles.cardSub}>최근 14일 · 운영자 방문 제외</p>
            </div>
            <Link href="/admin/stats" className={styles.more}>
              통계 자세히 <ChevronRightIcon />
            </Link>
          </div>
          <ol className={styles.chart} aria-label="날짜별 방문">
            {daily.map((d, i) => (
              <li key={d.date} className={styles.bar} title={`${shortDate(d.date)} 방문 ${d.visits} · 조회 ${d.views}`}>
                <span className={styles.barValue}>{d.visits || ""}</span>
                <span className={styles.barFill} style={{ height: `${Math.max(2, (d.visits / dailyMax) * 100)}%` }} />
                <span className={styles.barLabel}>{i === 0 || i === daily.length - 1 || i % 3 === 0 ? shortDate(d.date) : ""}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.card} aria-labelledby="todo-title">
          <div className={styles.cardHead}>
            <h2 id="todo-title" className={styles.cardTitle}>
              할 일
            </h2>
          </div>
          <ul className={styles.rows}>
            {tasks.map((t) => (
              <li key={t.label}>
                <Link href={t.href} className={styles.row}>
                  <span className={styles.rowLabel}>{t.label}</span>
                  <span className={`${styles.count} ${t.count ? styles.countOn : ""}`}>{t.count}</span>
                  <ChevronRightIcon />
                </Link>
              </li>
            ))}
          </ul>
          {todo.staleCount ? (
            <p className={styles.cardSub}>
              가장 오래된 가격: {todo.stalePrices[0]?.title} · {formatDay(todo.stalePrices[0]?.checkedOn, true)} 기준
            </p>
          ) : null}
        </section>
      </div>

      <div className={styles.rowThree}>
        <section className={styles.card} aria-labelledby="posts-title">
          <div className={styles.cardHead}>
            <div>
              <h2 id="posts-title" className={styles.cardTitle}>
                많이 본 게시물
              </h2>
              <p className={styles.cardSub}>최근 7일</p>
            </div>
          </div>
          {topPosts.length ? (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">게시물</th>
                  <th scope="col">조회</th>
                  <th scope="col">클릭</th>
                </tr>
              </thead>
              <tbody>
                {topPosts.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link href={`/admin/posts/${p.id}`} className={styles.cellLink}>
                        {p.title}
                      </Link>
                    </td>
                    <td>{p.views}</td>
                    <td>{p.clicks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className={styles.empty}>아직 기록이 없어요</p>
          )}
        </section>

        <section className={styles.card} aria-labelledby="zero-title">
          <div className={styles.cardHead}>
            <div>
              <h2 id="zero-title" className={styles.cardTitle}>
                찾았는데 없던 검색어
              </h2>
              <p className={styles.cardSub}>최근 30일 · 다음 콘텐츠 주제 후보</p>
            </div>
          </div>
          {todo.zeroSearches.length ? (
            <ol className={styles.rows}>
              {todo.zeroSearches.slice(0, 6).map((s) => (
                <li key={s.query} className={styles.row}>
                  <span className={styles.rowLabel}>{s.query}</span>
                  <span className={styles.count}>{s.count}번</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className={styles.empty}>없어요. 찾는 게 다 있었어요</p>
          )}
        </section>

        <section className={styles.card} aria-labelledby="content-title">
          <div className={styles.cardHead}>
            <h2 id="content-title" className={styles.cardTitle}>
              콘텐츠
            </h2>
          </div>
          <ul className={styles.rows}>
            <li>
              <Link href="/admin/posts" className={styles.row}>
                <span className={styles.rowLabel}>
                  게시물
                  <span className={styles.rowHint}>
                    {(["published", "scheduled", "draft", "hidden"] as const)
                      .filter((k) => byStatus[k] > 0)
                      .map((k) => `${STATUS_LABEL[k]} ${byStatus[k]}`)
                      .join(" · ")}
                  </span>
                </span>
                <span className={styles.count}>{Object.values(byStatus).reduce((a, b) => a + b, 0)}</span>
                <ChevronRightIcon />
              </Link>
            </li>
            {(
              [
                ["일정", schedules, "/admin/schedules"],
                ["장소", places, "/admin/places"],
                ["저장 목록", lists, "/admin/lists"],
              ] as const
            ).map(([label, n, href]) => (
              <li key={label}>
                <Link href={href} className={styles.row}>
                  <span className={styles.rowLabel}>{label}</span>
                  <span className={styles.count}>{n}</span>
                  <ChevronRightIcon />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AdminShell>
  );
}
