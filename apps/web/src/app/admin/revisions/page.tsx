import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@otbon/react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { createOperatorClient } from "@/lib/supabase/server";
import { REVISION_FIELDS } from "./fields";
import { RevisionActions } from "./revision-actions";
import styles from "../posts/[id]/page.module.css";

export const metadata: Metadata = { title: "제보자가 고친 일정", robots: { index: false, follow: false } };
export const instant = false;

function show(v: unknown): string {
  if (v == null || v === "") return "(비어 있음)";
  if (Array.isArray(v)) return v.length ? `${v.length}개` : "(비어 있음)";
  if (typeof v === "boolean") return v ? "예" : "아니요";
  if (typeof v === "object") return JSON.stringify(v).slice(0, 80);
  return String(v).slice(0, 80);
}

// 스레드로 제보한 회원이 고친 일정: 무엇이 바뀌었는지 보고 확인하거나 고치기 전으로 되돌린다.
export default async function AdminRevisionsPage() {
  await requireAdmin();
  const supabase = await createOperatorClient();
  const { data: revs } = await supabase
    .from("schedule_revisions")
    .select("id, schedule_id, editor_id, before, created_at")
    .is("reviewed_at", null)
    .order("created_at", { ascending: true })
    .limit(100);
  const scheduleIds = [...new Set((revs ?? []).map((r) => r.schedule_id))];
  const editorIds = [...new Set((revs ?? []).flatMap((r) => (r.editor_id ? [r.editor_id] : [])))];
  const [{ data: now }, { data: editors }] = await Promise.all([
    scheduleIds.length
      ? supabase.from("schedules").select("id, title, kind, starts_on, ends_on, starts_at, month_only, place_id, place_text, place_url, source_url, buy_url, image_credit, note, perks, perk_note, image_paths, schedule_tags(tags(name))").in("id", scheduleIds)
      : Promise.resolve({ data: [] as never[] }),
    editorIds.length ? supabase.from("profiles").select("id, nickname, threads_handle").in("id", editorIds) : Promise.resolve({ data: [] as never[] }),
  ]);
  const nowOf = new Map((now ?? []).map((s) => [s.id, s as unknown as Record<string, unknown> & { schedule_tags: { tags: { name: string } | null }[] }]));
  const editorOf = new Map((editors ?? []).map((e) => [e.id, e]));
  const fmt = new Intl.DateTimeFormat("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Seoul" });

  return (
    <AdminShell title="제보자가 고친 일정" back={{ href: "/admin", label: "대시보드" }}>
      <p className={styles.note}>
        스레드로 제보한 회원이 고친 일정이에요. 괜찮으면 <b>확인</b>, 잘못 고쳤으면 <b>되돌리기</b>를 눌러 주세요. 되돌리면 고치기 바로 전 내용으로 돌아가요.
      </p>
      {revs?.length ? (
        revs.map((r) => {
          const before = r.before as Record<string, unknown>;
          const cur = nowOf.get(r.schedule_id);
          const editor = r.editor_id ? editorOf.get(r.editor_id) : null;
          const changes = cur
            ? REVISION_FIELDS.filter((f) => JSON.stringify(before[f.key] ?? null) !== JSON.stringify(cur[f.key] ?? null)).map((f): { label: string; from: string; to: string } => ({
                label: f.label,
                from: show(before[f.key]),
                to: show(cur[f.key]),
              }))
            : [];
          const tagsNow = cur ? cur.schedule_tags.flatMap((st) => (st.tags ? [st.tags.name] : [])).sort().join(", ") : "";
          const tagsBefore = Array.isArray(before.tags) ? [...(before.tags as string[])].sort().join(", ") : "";
          if (cur && tagsNow !== tagsBefore) changes.push({ label: "작품", from: tagsBefore || "(비어 있음)", to: tagsNow || "(비어 있음)" });
          return (
            <section key={r.id} className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <Link href={`/schedule/${r.schedule_id}`}>{show(before.title)}</Link>
              </h2>
              <p className={styles.note}>
                {editor ? `${editor.nickname}${editor.threads_handle ? ` · @${editor.threads_handle}` : ""}` : "회원"} · {fmt.format(new Date(r.created_at))} 수정
              </p>
              {cur ? (
                changes.length ? (
                  <ul className={styles.note}>
                    {changes.map((c) => (
                      <li key={c.label}>
                        <b>{c.label}</b>: {c.from} → {c.to}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={styles.note}>지금 내용과 달라진 칸이 없어요(이미 되돌렸거나 다시 고쳤을 수 있어요).</p>
                )
              ) : (
                <p className={styles.note}>일정이 지워졌어요.</p>
              )}
              <RevisionActions id={r.id} />
            </section>
          );
        })
      ) : (
        <EmptyState title="확인할 수정이 없어요" />
      )}
    </AdminShell>
  );
}
