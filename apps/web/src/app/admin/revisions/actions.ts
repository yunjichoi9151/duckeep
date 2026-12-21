"use server";

// 제보자 수정 기록: 확인(그대로 두기) 또는 고치기 전으로 되돌리기
import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { CONTENT_TAG } from "@/lib/supabase/public";
import { createOperatorClient } from "@/lib/supabase/server";
import { REVISION_FIELDS } from "./fields";

function done() {
  updateTag(CONTENT_TAG);
  refresh();
}

export async function markRevisionReviewed(id: number) {
  await requireAdmin();
  const supabase = await createOperatorClient();
  await supabase.from("schedule_revisions").update({ reviewed_at: new Date().toISOString() }).eq("id", id);
  done();
}

export async function revertRevision(id: number) {
  await requireAdmin();
  const supabase = await createOperatorClient();
  const { data: rev } = await supabase.from("schedule_revisions").select("schedule_id, before").eq("id", id).maybeSingle();
  if (!rev) return;
  const before = rev.before as Record<string, unknown>;
  const values: Record<string, unknown> = {};
  for (const f of REVISION_FIELDS) if (f.key in before) values[f.key] = before[f.key];
  const { error } = await supabase.from("schedules").update(values as never).eq("id", rev.schedule_id);
  if (error) throw new Error("되돌리지 못했어요");
  const names = Array.isArray(before.tags) ? (before.tags as unknown[]).filter((t): t is string => typeof t === "string") : [];
  if (names.length) {
    // 그사이 지워진 태그가 있어도 남은 태그는 되돌린다. 하나도 못 찾으면 지금 태그를 그대로 둔다(태그 없는 일정이 되지 않게)
    const { data: tags } = await supabase.from("tags").select("id").in("name", names);
    const ids = (tags ?? []).map((t) => t.id);
    if (ids.length) {
      const { error: clearError } = await supabase.from("schedule_tags").delete().eq("schedule_id", rev.schedule_id);
      const { error: insertError } = clearError
        ? { error: clearError }
        : await supabase.from("schedule_tags").insert(ids.map((tag_id) => ({ schedule_id: rev.schedule_id, tag_id })));
      if (insertError) throw new Error("내용은 되돌렸지만 작품을 되돌리지 못했어요");
    }
  }
  await supabase.from("schedule_revisions").update({ reviewed_at: new Date().toISOString() }).eq("id", id);
  done();
}
