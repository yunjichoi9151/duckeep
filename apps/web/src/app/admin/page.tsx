import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@otbon/react";
import { AdminShell } from "@/components/admin/admin-shell";
import { ChevronRightIcon, PlusIcon } from "@/components/icons";
import { requireAdmin } from "@/lib/admin";
import { AI_FAIL_LABEL, getAiAlert, getAiCredit } from "@/lib/ai-status";
import { resumeAiAction } from "./actions";
import { countNewInquiries, countRecentClientErrors, getStats, getTodo } from "@/lib/admin-data";
import { createOperatorClient } from "@/lib/supabase/server";
import { TrendChart } from "@/components/admin/trend-chart";
import styles from "./dashboard.module.css";

export const metadata: Metadata = { title: "관리", robots: { index: false, follow: false } };

// 운영자마다 내용이 달라 미리 만들어 둘 수 없는 화면이다. 요청 때마다 서버에서 그린다.
export const instant = false;

// 대시보드: 들어오자마자 "지금 할 일"이 보이게 한다.
//   알림(AI 멈춤·크레딧) → 할 일(있는 것만) → 이용 추이(지표·기간을 고르는 막대 그래프) → 찾았는데 없던 검색어(있을 때만)
//   넓은 화면에서는 할 일을 오른쪽에 둔다
//   많이 본 게시물·유입 경로는 통계 화면에서 본다.
export default async function AdminHome() {
  await requireAdmin();
  const supabase = await createOperatorClient();
  // 날짜가 월(또는 연도)까지만 정해진 판매 중 그 기간이 지난 것(연기됐거나 날짜가 나왔는지 확인할 일정)
  const thisMonth = `${new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date()).slice(0, 7)}-01`;
  const [stats, newInquiries, reports, claims, todo, aiAlert, aiCredit, recentErrors, undated, revisions] = await Promise.all([
    getStats(60),
    countNewInquiries(),
    supabase.from("reports").select("id", { count: "exact", head: true }).is("resolved_at", null),
    supabase.from("threads_claims").select("user_id", { count: "exact", head: true }).not("requested_at", "is", null).is("rejected_at", null),
    getTodo(),
    getAiAlert(),
    getAiCredit(),
    countRecentClientErrors(),
    // 연도만 정해진 것(1월 1일 ~ 12월 31일)은 그해가 지나야 확인할 일정
    supabase.from("schedules").select("id").eq("month_only", true).eq("status", "published").lt("starts_on", thisMonth).or(`ends_on.is.null,ends_on.lt.${thisMonth}`).order("starts_on").limit(50),
    supabase.from("schedule_revisions").select("id", { count: "exact", head: true }).is("reviewed_at", null),
  ]);

  const tasks = [
    { label: "처리 안 한 신고", count: reports.count ?? 0, href: "/admin/reports" },
    { label: "스레드 인증 요청", count: claims.count ?? 0, href: "/admin/threads" },
    { label: "새 문의", count: newInquiries, href: "/admin/inquiries" },
    { label: "제보자가 고친 일정", count: revisions.count ?? 0, href: "/admin/revisions" },
    { label: "최근 24시간 화면 오류", count: recentErrors, href: "/admin/errors" },
    {
      label: "판매 날짜 확인이 필요한 일정",
      count: undated.data?.length ?? 0,
      href: undated.data?.[0] ? `/admin/schedules/${undated.data[0].id}` : "/admin/schedules",
    },
    {
      label: "장소 등록이 필요한 일정",
      count: todo.needsPlace.length,
      href: todo.needsPlace[0] ? `/admin/schedules/${todo.needsPlace[0].id}` : "/admin/schedules",
    },
  ].filter((t) => t.count > 0);


  return (
    <AdminShell
      title="대시보드"
      width="wide"
      end={
        <>
          {/* 좁은 화면에서는 자주 쓰는 '일정'만(게시물은 게시물 화면에서) */}
          <span className={styles.hideSm}>
            <Button href="/admin/posts/new" variant="outline" size="sm" iconStart={<PlusIcon />}>
              게시물
            </Button>
          </span>
          <Button href="/admin/schedules/new" size="sm" iconStart={<PlusIcon />}>
            일정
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
              {aiAlert.paused ? "다시 켜기" : "알림 지우기"}
            </Button>
          </form>
        </div>
      ) : null}

      {aiCredit.credit != null && aiCredit.low ? (
        <div className={styles.alert} role="alert">
          <div className={styles.alertText}>
            <strong>AI 크레딧이 얼마 안 남았어요</strong>
            <span>약 ${aiCredit.remaining.toFixed(2)} 남았어요. 충전한 뒤 새 잔액을 적어 주세요.</span>
          </div>
          <Button href="/admin/settings#ai" size="sm" variant="outline">
            잔액 적기
          </Button>
        </div>
      ) : null}

      {/* 넓은 화면: 왼쪽 이용 추이, 오른쪽 할 일·없던 검색어 */}
      <div className={styles.layout}>
        <div className={styles.main}>
          <section className={styles.card} aria-labelledby="trend-title">
            <div className={styles.cardHead}>
              <h2 id="trend-title" className={styles.cardTitle}>
                이용 추이
              </h2>
              <Link href="/admin/stats" className={styles.more}>
                통계 <ChevronRightIcon />
              </Link>
            </div>
            <TrendChart days={stats.daily} />
            {!stats.recording ? <p className={styles.cardSub}>이 서버는 방문을 기록하지 않아요. 운영 사이트 기록만 쌓여요.</p> : null}
          </section>
          {todo.zeroSearches.length ? (
            <section className={styles.card} aria-labelledby="zero-title">
              <div>
                <h2 id="zero-title" className={styles.cardTitle}>
                  찾았는데 없던 검색어
                </h2>
                <p className={styles.cardSub}>최근 30일</p>
              </div>
              <ol className={styles.rows}>
                {todo.zeroSearches.map((s) => (
                  <li key={s.query} className={styles.row}>
                    <span className={styles.rowLabel}>{s.query}</span>
                    <span className={styles.count}>{s.count}번</span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>
        <div className={styles.side}>
          <section className={styles.card} aria-labelledby="todo-title">
            <h2 id="todo-title" className={styles.cardTitle}>
              할 일
            </h2>
            {tasks.length ? (
              <ul className={styles.rows}>
                {tasks.map((t) => (
                  <li key={t.label}>
                    <Link href={t.href} className={styles.row}>
                      <span className={styles.rowLabel}>{t.label}</span>
                      <span className={styles.countOn}>{t.count}</span>
                      <ChevronRightIcon />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.empty}>지금 처리할 일이 없어요</p>
            )}
          </section>

        </div>
      </div>
    </AdminShell>
  );
}
