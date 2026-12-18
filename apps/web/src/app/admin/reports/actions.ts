"use server";

// 신고 처리. 운영자만. 처리하면 그 글의 열린 신고를 모두 닫는다.
import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { CONTENT_TAG } from "@/lib/supabase/public";
import { createOperatorClient } from "@/lib/supabase/server";

export type ReportDecision = "restore" | "hide" | "dismiss";

export async function decideReport(kind: "schedule" | "brag" | "note", targetId: number, decision: ReportDecision) {
  await requireAdmin();
  const supabase = await createOperatorClient();
  const now = new Date().toISOString();
  if (decision !== "dismiss") {
    const values =
      decision === "restore"
        ? { status: "published" as const, moderated_at: null }
        : { status: "hidden" as const, moderated_at: now };
    const { error } =
      kind === "schedule"
        ? await supabase.from("schedules").update(values).eq("id", targetId)
        : kind === "brag"
          ? await supabase.from("brags").update(values).eq("id", targetId)
          : await supabase.from("schedule_notes").update({ moderated_at: values.moderated_at }).eq("id", targetId);
    if (error) throw new Error("바꾸지 못했어요");
  }
  const { error } = await supabase
    .from("reports")
    .update({ resolved_at: now })
    .eq("target_kind", kind)
    .eq("target_id", targetId)
    .is("resolved_at", null);
  if (error) throw new Error("신고를 닫지 못했어요");
  updateTag(CONTENT_TAG);
  refresh();
}

/** 회원 정지·해제. 정지되면 일정 올리기·좋아요·신고를 못 하고, 로그인하면 바로 로그아웃된다 */
export async function setMemberBan(userId: string, banned: boolean) {
  await requireAdmin();
  const supabase = await createOperatorClient();
  const { error } = await supabase
    .from("profiles")
    .update({ banned_at: banned ? new Date().toISOString() : null })
    .eq("id", userId);
  if (error) throw new Error("바꾸지 못했어요");
  refresh();
}
