import type { Metadata } from "next";
import { Badge, EmptyState, TextButton } from "@otbon/react";
import { formatPeriod } from "@duckeep/shared";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { REPORT_REASONS, type ReportReason } from "@/lib/report-reasons";
import { createClient } from "@/lib/supabase/server";
import { ReportActions } from "./report-actions";
import styles from "../posts/[id]/page.module.css";
import own from "./page.module.css";

export const metadata: Metadata = { title: "신고", robots: { index: false, follow: false } };
export const instant = false;

// 아직 처리하지 않은 신고를 글마다 묶어 보여 준다. 3명이 신고한 글은 이미 가려져 있다.
export default async function AdminReportsPage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data: reports } = await supabase
    .from("reports")
    .select("id, target_kind, target_id, reason, detail, created_at")
    .is("resolved_at", null)
    .order("created_at", { ascending: false })
    .limit(500);

  const groups = new Map<string, { kind: "schedule" | "brag"; id: number; items: NonNullable<typeof reports> }>();
  for (const r of reports ?? []) {
    const key = `${r.target_kind}:${r.target_id}`;
    const g = groups.get(key) ?? { kind: r.target_kind as "schedule" | "brag", id: r.target_id, items: [] };
    g.items.push(r);
    groups.set(key, g);
  }

  const scheduleIds = [...groups.values()].filter((g) => g.kind === "schedule").map((g) => g.id);
  const { data: schedules } = scheduleIds.length
    ? await supabase.from("schedules").select("id, title, starts_on, ends_on, status, moderated_at, author_id").in("id", scheduleIds)
    : { data: [] };
  const authorIds = [...new Set((schedules ?? []).map((s) => s.author_id).filter((x): x is string => !!x))];
  const { data: authors } = authorIds.length
    ? await supabase.from("profiles").select("id, nickname, banned_at").in("id", authorIds)
    : { data: [] };
  const scheduleById = new Map((schedules ?? []).map((s) => [s.id, s]));
  const authorById = new Map((authors ?? []).map((a) => [a.id, a]));

  return (
    <AdminShell title="신고" back={{ href: "/admin", label: "관리" }}>
      <p className={styles.note}>
        서로 다른 회원 3명이 신고하면 바로 가려져요. 확인한 뒤 다시 공개하거나, 가린 채로 두거나, 신고만 닫아요.
      </p>
      {groups.size ? (
        <ul className={own.list}>
          {[...groups.values()].map((g) => {
            const s = g.kind === "schedule" ? scheduleById.get(g.id) : undefined;
            const author = s?.author_id ? authorById.get(s.author_id) : undefined;
            const counts = new Map<string, number>();
            g.items.forEach((r) => counts.set(r.reason, (counts.get(r.reason) ?? 0) + 1));
            return (
              <li key={`${g.kind}:${g.id}`} className={own.card}>
                <div className={own.head}>
                  {s ? (
                    <TextButton href={`/admin/schedules/${s.id}`}>{s.title}</TextButton>
                  ) : (
                    <span>{g.kind === "brag" ? "자랑글" : "일정"} #{g.id} (지워짐)</span>
                  )}
                  {s?.moderated_at ? <Badge tone="danger">가려짐</Badge> : s?.status === "published" ? <Badge tone="success">공개 중</Badge> : null}
                </div>
                {s ? (
                  <p className={own.meta}>
                    {formatPeriod(s.starts_on, s.ends_on)} · {author ? `${author.nickname}${author.banned_at ? " (정지됨)" : ""}` : "운영자"}
                  </p>
                ) : null}
                <ul className={own.reasons}>
                  {[...counts.entries()].map(([reason, n]) => (
                    <li key={reason}>
                      {REPORT_REASONS[reason as ReportReason] ?? reason} {n}건
                    </li>
                  ))}
                </ul>
                {g.items.some((r) => r.detail) ? (
                  <ul className={own.details}>
                    {g.items
                      .filter((r) => r.detail)
                      .map((r) => (
                        <li key={r.id}>{r.detail}</li>
                      ))}
                  </ul>
                ) : null}
                <ReportActions
                  kind={g.kind}
                  id={g.id}
                  exists={!!s || g.kind !== "schedule"}
                  author={author ? { id: author.id, nickname: author.nickname, banned: !!author.banned_at } : null}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title="처리할 신고가 없어요" />
      )}
    </AdminShell>
  );
}
