import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState } from "@otbon/react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { listClientErrors } from "@/lib/admin-data";
import { ResolveError } from "./resolve-error";
import styles from "../inquiries/page.module.css";

export const metadata: Metadata = { title: "오류 기록", robots: { index: false, follow: false } };
export const instant = false;

const when = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

// 방문자 화면에서 난 오류를 자동으로 모은 것. 같은 오류는 묶어서 횟수로 보여 준다. 고쳤으면 '고쳤어요'로 지운다
export default async function ClientErrorsPage() {
  await requireAdmin();
  const errors = await listClientErrors();

  return (
    <AdminShell title="오류 기록" back={{ href: "/admin", label: "대시보드" }}>
      <p className={styles.note}>방문자 화면에서 난 오류를 자동으로 모아요(운영 사이트만, 90일 보관). 누가 겪었는지는 남기지 않아요.</p>
      {errors.length ? (
        <ul className={styles.list}>
          {errors.map((e) => (
            <li key={e.fingerprint} className={styles.card}>
              <div className={styles.head}>
                <Badge tone={e.recent ? "danger" : "neutral"}>{e.count.toLocaleString("ko-KR")}번</Badge>
                {e.days > 1 ? <span className={styles.meta}>{e.days}일에 걸쳐</span> : null}
                <span className={styles.date}>마지막 {when.format(new Date(e.lastAt))}</span>
              </div>
              <p className={styles.message}>{e.message}</p>
              {e.page ? (
                <p className={styles.meta}>
                  화면:{" "}
                  <Link href={e.page} target="_blank" className={styles.link}>
                    {e.page}
                  </Link>
                </p>
              ) : null}
              {e.device ? <p className={styles.meta}>기기: {e.device}</p> : null}
              {e.stack ? (
                <details>
                  <summary className={styles.stackToggle}>호출 위치 보기</summary>
                  <pre className={styles.stack}>{e.stack}</pre>
                </details>
              ) : null}
              <ResolveError fingerprint={e.fingerprint} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="기록된 오류가 없어요" />
      )}
    </AdminShell>
  );
}
