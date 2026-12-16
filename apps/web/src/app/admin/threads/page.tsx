import type { Metadata } from "next";
import { EmptyState, TextButton } from "@otbon/react";
import { AdminShell } from "@/components/admin/admin-shell";
import { ExternalIcon } from "@/components/icons";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { threadsProfileUrl } from "@/lib/threads";
import { ThreadsClaimActions } from "./claim-actions";
import styles from "../posts/[id]/page.module.css";
import own from "../reports/page.module.css";

export const metadata: Metadata = { title: "스레드 인증", robots: { index: false, follow: false } };
export const instant = false;

// 확인을 요청한 스레드 아이디 인증. 프로필을 열어 소개글에 코드가 있으면 승인한다.
export default async function AdminThreadsPage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data: claims } = await supabase
    .from("threads_claims")
    .select("user_id, handle, code, requested_at")
    .not("requested_at", "is", null)
    .order("requested_at")
    .limit(200);
  const ids = (claims ?? []).map((c) => c.user_id);
  const { data: profiles } = ids.length ? await supabase.from("profiles").select("id, nickname").in("id", ids) : { data: [] };
  const names = new Map((profiles ?? []).map((p) => [p.id, p.nickname]));
  const fmt = new Intl.DateTimeFormat("ko-KR", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Seoul" });

  return (
    <AdminShell title="스레드 인증" back={{ href: "/admin", label: "관리" }}>
      <p className={styles.note}>
        프로필을 열어 소개글에 코드가 그대로 있으면 승인해요. 비공개 프로필이거나 코드가 없으면 반려해요. 승인하면 그 회원의 글에 &lsquo;@아이디 ✓&rsquo;가 붙어요.
      </p>
      {claims?.length ? (
        <ul className={own.list}>
          {claims.map((c) => (
            <li key={c.user_id} className={own.card}>
              <div className={own.head}>
                <strong>{names.get(c.user_id) ?? "회원"}</strong>
                <TextButton href={threadsProfileUrl(c.handle)} isExternal iconEnd={<ExternalIcon />}>
                  @{c.handle}
                </TextButton>
              </div>
              <p className={own.meta}>
                코드 <strong>{c.code}</strong> · {c.requested_at ? fmt.format(new Date(c.requested_at)) : ""} 요청
              </p>
              <ThreadsClaimActions userId={c.user_id} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="확인할 요청이 없어요" />
      )}
    </AdminShell>
  );
}
