import type { Metadata } from "next";
import { EmptyState, List, ListItem } from "@otbon/react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { createOperatorClient } from "@/lib/supabase/server";
import { threadsProfileUrl } from "@/lib/threads";
import { ClaimActions } from "./claim-actions";
import { ClearThreadsButton, RemoveReporterCreditButton, ReporterCreditForm, ThreadsHandleForm } from "./threads-form";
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
  // 인증 아이디와 같은 글자를 활동명으로 쓰는 다른 회원(인증 전부터 쓰던 사람). 화면에는 "아이디 ✓"와 체크 없는 "아이디"로 갈려 보이지만 헷갈릴 수 있어 표시한다
  const handles = [...(verified ?? []).map((v) => v.threads_handle!), ...(claims ?? []).map((c) => c.handle)];
  const { data: lookalikes } = handles.length ? await supabase.from("profiles").select("id, nickname").in("nickname", handles) : { data: [] };
  const lookalikeOf = (handle: string, selfId: string) => (lookalikes ?? []).find((p) => p.nickname.toLowerCase() === handle && p.id !== selfId);
  // 이름 공개를 허락한 제보자(가입 안 해도 일정에 아이디가 보인다)와 각자 제보한 일정 수
  const { data: credits } = await supabase.from("reporter_credits").select("handle, created_at").order("created_at", { ascending: false });
  const creditCounts = new Map<string, number>();
  if (credits?.length) {
    const { data: rows } = await createAdminClient().from("schedule_reporters").select("handle").in("handle", credits.map((c) => c.handle));
    (rows ?? []).forEach((r) => creditCounts.set(r.handle, (creditCounts.get(r.handle) ?? 0) + 1));
  }
  const fmt = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "short", day: "numeric", timeZone: "Asia/Seoul" });

  return (
    <AdminShell title="스레드 인증" back={{ href: "/admin", label: "대시보드" }}>
      <p className={styles.note}>
        DM으로 받은 코드를 보고, <b>보낸 계정이 요청한 아이디와 같고 코드가 맞으면</b> 붙여요. 붙이면 그 회원은 &lsquo;아이디 ✓&rsquo;로 보여요.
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
      <section className={styles.section} aria-labelledby="threads-credits">
        <h2 id="threads-credits" className={styles.sectionTitle}>
          이름 공개를 허락한 제보자 {credits?.length ?? 0}명
        </h2>
        <p className={styles.note}>
          협업 계정처럼 <b>이름을 밝혀도 된다고 허락받은</b> 제보자만 넣어요. 덕킵에 가입하지 않아도 일정에 &lsquo;@아이디 님이 제보해 준 일정&rsquo;으로 보이고, 누르면 스레드 프로필로 가요. 넣지 않은 제보자 아이디는 공개되지 않아요.
        </p>
        <ReporterCreditForm />
        {credits?.length ? (
          <List aria-label="이름 공개를 허락한 제보자">
            {credits.map((c) => (
              <ListItem
                key={c.handle}
                title={`@${c.handle}`}
                description={`제보한 일정 ${creditCounts.get(c.handle) ?? 0}개 · ${fmt.format(new Date(c.created_at))} 허락`}
                end={<RemoveReporterCreditButton handle={c.handle} />}
              />
            ))}
          </List>
        ) : null}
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
