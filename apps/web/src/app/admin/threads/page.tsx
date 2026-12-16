import type { Metadata } from "next";
import { EmptyState, List, ListItem } from "@otbon/react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { threadsProfileUrl } from "@/lib/threads";
import { ClearThreadsButton, ThreadsHandleForm } from "./threads-form";
import styles from "../posts/[id]/page.module.css";

export const metadata: Metadata = { title: "스레드 인증", robots: { index: false, follow: false } };
export const instant = false;

// 문의하기로 요청받은 스레드 아이디 인증을 붙이고, 인증된 회원을 관리한다.
export default async function AdminThreadsPage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data: verified } = await supabase
    .from("profiles")
    .select("id, nickname, threads_handle, threads_verified_at")
    .not("threads_handle", "is", null)
    .order("threads_verified_at", { ascending: false })
    .limit(500);
  const fmt = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "short", day: "numeric", timeZone: "Asia/Seoul" });

  return (
    <AdminShell title="스레드 인증" back={{ href: "/admin", label: "대시보드" }}>
      <p className={styles.note}>
        회원이 문의하기로 요청하면, 그 스레드 계정이 본인인지 확인한 뒤 붙여요(예: 그 계정에서 받은 DM). 붙이면 그 회원의 일정·자랑에 &lsquo;@아이디 ✓&rsquo;가 보여요.
        스레드 아이디는 인스타 아이디를 따라 바뀌니, 아이디를 바꿨다는 연락을 받으면 다시 붙이거나 떼요.
      </p>
      <section className={styles.section} aria-labelledby="threads-add">
        <h2 id="threads-add" className={styles.sectionTitle}>
          인증 붙이기
        </h2>
        <ThreadsHandleForm />
      </section>
      <section className={styles.section} aria-labelledby="threads-list">
        <h2 id="threads-list" className={styles.sectionTitle}>
          인증된 회원 {verified?.length ?? 0}명
        </h2>
        {verified?.length ? (
          <List aria-label="인증된 회원">
            {verified.map((v) => (
              <ListItem
                key={v.id}
                title={`${v.nickname} · @${v.threads_handle}`}
                description={`${v.threads_verified_at ? fmt.format(new Date(v.threads_verified_at)) : ""} 인증 · ${threadsProfileUrl(v.threads_handle!)}`}
                end={<ClearThreadsButton userId={v.id} nickname={v.nickname} />}
              />
            ))}
          </List>
        ) : (
          <EmptyState title="아직 인증된 회원이 없어요" />
        )}
      </section>
    </AdminShell>
  );
}
