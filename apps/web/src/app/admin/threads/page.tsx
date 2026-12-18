import type { Metadata } from "next";
import { EmptyState, List, ListItem } from "@otbon/react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { createOperatorClient } from "@/lib/supabase/server";
import { threadsProfileUrl } from "@/lib/threads";
import { ClaimActions } from "./claim-actions";
import { ClearThreadsButton, ThreadsHandleForm } from "./threads-form";
import styles from "../posts/[id]/page.module.css";

export const metadata: Metadata = { title: "스레드 인증", robots: { index: false, follow: false } };
export const instant = false;

// 스레드 아이디 인증: DM으로 받은 코드를 확인해 요청을 붙이거나 돌려보내고, 인증된 회원을 관리한다.
export default async function AdminThreadsPage() {
  await requireAdmin();
  const supabase = await createOperatorClient();
  const { data: verified } = await supabase
    .from("profiles")
    .select("id, nickname, threads_handle, threads_verified_at")
    .not("threads_handle", "is", null)
    .order("threads_verified_at", { ascending: false })
    .limit(500);
  const { data: claims } = await supabase
    .from("threads_claims")
    .select("user_id, handle, code, requested_at")
    .not("requested_at", "is", null)
    .is("rejected_at", null)
    .order("requested_at", { ascending: true })
    .limit(200);
  const claimIds = (claims ?? []).map((c) => c.user_id);
  const { data: claimers } = claimIds.length ? await supabase.from("profiles").select("id, nickname").in("id", claimIds) : { data: [] };
  const nickOf = new Map((claimers ?? []).map((p) => [p.id, p.nickname]));
  // 인증 아이디와 같은 글자를 활동명으로 쓰는 다른 회원(인증 전부터 쓰던 사람). 화면에는 "@아이디 ✓"와 "아이디"로 갈려 보이지만 헷갈릴 수 있어 표시한다
  const handles = [...(verified ?? []).map((v) => v.threads_handle!), ...(claims ?? []).map((c) => c.handle)];
  const { data: lookalikes } = handles.length ? await supabase.from("profiles").select("id, nickname").in("nickname", handles) : { data: [] };
  const lookalikeOf = (handle: string, selfId: string) => (lookalikes ?? []).find((p) => p.nickname.toLowerCase() === handle && p.id !== selfId);
  const fmt = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "short", day: "numeric", timeZone: "Asia/Seoul" });

  return (
    <AdminShell title="스레드 인증" back={{ href: "/admin", label: "대시보드" }}>
      <p className={styles.note}>
        회원이 계정 설정에서 코드를 받아, 그 스레드 계정으로 덕킵 스레드에 DM을 보내요. 스레드 DM에서 <b>보낸 계정이 요청한 아이디와 같고 코드가 맞는지</b> 보고
        붙이기를 눌러요. 붙이면 그 회원은 활동명 대신 &lsquo;@아이디 ✓&rsquo;로 보여요. 스레드 아이디는 인스타 아이디를 따라 바뀌니, 바뀌면 다시 요청하게 해요.
      </p>
      <section className={styles.section} aria-labelledby="threads-claims">
        <h2 id="threads-claims" className={styles.sectionTitle}>
          확인 기다리는 요청 {claims?.length ?? 0}개
        </h2>
        {claims?.length ? (
          <List aria-label="인증 요청">
            {claims.map((c) => (
              <ListItem
                key={c.user_id}
                title={`${c.code} · @${c.handle}`}
                description={`${nickOf.get(c.user_id) ?? "회원"} · ${c.requested_at ? fmt.format(new Date(c.requested_at)) : ""} 요청${lookalikeOf(c.handle, c.user_id) ? ` · 같은 활동명 쓰는 회원 있음(${lookalikeOf(c.handle, c.user_id)!.nickname})` : ""}`}
                end={<ClaimActions userId={c.user_id} handle={c.handle} />}
              />
            ))}
          </List>
        ) : (
          <EmptyState title="기다리는 요청이 없어요" />
        )}
      </section>
      <section className={styles.section} aria-labelledby="threads-add">
        <h2 id="threads-add" className={styles.sectionTitle}>
          직접 붙이기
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
                description={`${v.threads_verified_at ? fmt.format(new Date(v.threads_verified_at)) : ""} 인증 · ${threadsProfileUrl(v.threads_handle!)}${lookalikeOf(v.threads_handle!, v.id) ? ` · 같은 활동명 쓰는 회원 있음(${lookalikeOf(v.threads_handle!, v.id)!.nickname})` : ""}`}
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
