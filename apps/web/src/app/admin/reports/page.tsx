import type { Metadata } from "next";
import { Badge, EmptyState, TextButton } from "@otbon/react";
import { formatPeriod, seoulYear } from "@duckeep/shared";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { bragPhotoUrl } from "@/lib/brag";
import { REPORT_REASONS, type ReportReason } from "@/lib/report-reasons";
import { createOperatorClient } from "@/lib/supabase/server";
import { ReportActions } from "./report-actions";
import styles from "../posts/[id]/page.module.css";
import own from "./page.module.css";

export const metadata: Metadata = { title: "신고", robots: { index: false, follow: false } };
export const instant = false;

// 아직 처리하지 않은 신고를 글마다 묶어 보여 준다. 3명이 신고한 글은 이미 가려져 있다.
export default async function AdminReportsPage() {
  await requireAdmin();
  const supabase = await createOperatorClient();
  const { data: reports } = await supabase
    .from("reports")
    .select("id, target_kind, target_id, reason, detail, created_at")
    .is("resolved_at", null)
    .order("created_at", { ascending: false })
    .limit(500);

  const groups = new Map<string, { kind: "schedule" | "brag" | "note"; id: number; items: NonNullable<typeof reports> }>();
  for (const r of reports ?? []) {
    const key = `${r.target_kind}:${r.target_id}`;
    const g = groups.get(key) ?? { kind: r.target_kind as "schedule" | "brag" | "note", id: r.target_id, items: [] };
    g.items.push(r);
    groups.set(key, g);
  }

  const scheduleIds = [...groups.values()].filter((g) => g.kind === "schedule").map((g) => g.id);
  const { data: schedules } = scheduleIds.length
    ? await supabase.from("schedules").select("id, title, starts_on, ends_on, month_only, status, moderated_at, author_id").in("id", scheduleIds)
    : { data: [] };
  const bragIds = [...groups.values()].filter((g) => g.kind === "brag").map((g) => g.id);
  const { data: brags } = bragIds.length
    ? await supabase.from("brags").select("id, body, photo_paths, status, moderated_at, author_id").in("id", bragIds)
    : { data: [] };
  const noteIds = [...groups.values()].filter((g) => g.kind === "note").map((g) => g.id);
  const { data: notes } = noteIds.length
    ? await supabase.from("schedule_notes").select("id, kind, body, photo_paths, moderated_at, author_id, schedule_id").in("id", noteIds)
    : { data: [] };
  const authorIds = [
    ...new Set([...(schedules ?? []), ...(brags ?? []), ...(notes ?? [])].map((s) => s.author_id).filter((x): x is string => !!x)),
  ];
  const { data: authors } = authorIds.length
    ? await supabase.from("profiles").select("id, nickname, banned_at").in("id", authorIds)
    : { data: [] };
  const scheduleById = new Map((schedules ?? []).map((s) => [s.id, s]));
  const bragById = new Map((brags ?? []).map((b) => [b.id, b]));
  const noteById = new Map((notes ?? []).map((n) => [n.id, n]));
  const authorById = new Map((authors ?? []).map((a) => [a.id, a]));

  return (
    <AdminShell title="신고" back={{ href: "/admin", label: "대시보드" }}>
      <p className={styles.note}>서로 다른 회원 3명이 신고하면 바로 가려져요. 확인한 뒤 다시 공개하거나, 가린 채로 두거나, 신고만 닫아요.</p>
      {groups.size ? (
        <ul className={own.list}>
          {[...groups.values()].map((g) => {
            const s = g.kind === "schedule" ? scheduleById.get(g.id) : undefined;
            const b = g.kind === "brag" ? bragById.get(g.id) : undefined;
            const n = g.kind === "note" ? noteById.get(g.id) : undefined;
            const target = s ?? b ?? (n ? { ...n, status: n.moderated_at ? "hidden" : "published" } : undefined);
            const authorId = target?.author_id;
            const author = authorId ? authorById.get(authorId) : undefined;
            const counts = new Map<string, number>();
            g.items.forEach((r) => counts.set(r.reason, (counts.get(r.reason) ?? 0) + 1));
            return (
              <li key={`${g.kind}:${g.id}`} className={own.card}>
                <div className={own.head}>
                  {s ? (
                    <TextButton href={`/admin/schedules/${s.id}`}>{s.title}</TextButton>
                  ) : b ? (
                    <span>자랑글: {b.body.slice(0, 40) || "(사진만)"}</span>
                  ) : n ? (
                    <TextButton href={`/schedule/${n.schedule_id}`}>
                      {`${n.kind === "live" ? "실시간 소식" : "후기"}: ${n.body.slice(0, 40) || "(사진만)"}`}
                    </TextButton>
                  ) : (
                    <span>{g.kind === "brag" ? "자랑글" : g.kind === "note" ? "실시간 소식·후기" : "일정"} #{g.id} (지워짐)</span>
                  )}
                  {target?.moderated_at ? (
                    <Badge tone="danger">가려짐</Badge>
                  ) : target?.status === "published" ? (
                    <Badge tone="success">공개 중</Badge>
                  ) : null}
                </div>
                {(b ?? n)?.photo_paths.length ? (
                  <div className={own.photos}>
                    {(b ?? n)!.photo_paths.map((p) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={p} src={bragPhotoUrl(p)} alt="" />
                    ))}
                  </div>
                ) : null}
                {target ? (
                  <p className={own.meta}>
                    {s ? `${formatPeriod(s.starts_on, s.ends_on, s.month_only, seoulYear())} · ` : ""}
                    {author ? `${author.nickname}${author.banned_at ? " (정지됨)" : ""}` : "운영자"}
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
                  exists={!!target}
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
