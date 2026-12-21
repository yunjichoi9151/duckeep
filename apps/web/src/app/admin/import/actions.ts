"use server";

// 스레드 글 가져오기: 분석(나누기·묶기·기존 일정과 맞추기) → 관리자가 고른 대로 적용(새 일정은 숨김 초안, 기존 일정은 빈 칸·날짜만 고침).
import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { setScheduleReporter } from "@/lib/schedule-reporter";
import { operatorMemberId } from "@/lib/operator";
import { CONTENT_TAG } from "@/lib/supabase/public";
import { createAdminClient } from "@/lib/supabase/admin";
import { createOperatorClient } from "@/lib/supabase/server";
import { normalizeThreadsHandle } from "@/lib/threads";
import type { PasteDraft } from "@/lib/threads-paste";
import type { TablesUpdate } from "@duckeep/shared";
import { dateColumns, planImport, planUpdate, type ExistingSchedule, type ImportAction, type ImportItem } from "./plan";

async function loadExisting(): Promise<ExistingSchedule[]> {
  const supabase = await createOperatorClient();
  const { data } = await supabase
    .from("schedules")
    .select("id, title, starts_on, ends_on, month_only, source_url, image_credit, note, status, schedule_tags(tags(name))")
    .in("kind", ["release", "preorder"])
    .order("id", { ascending: false })
    .limit(2000);
  const ids = (data ?? []).map((s) => s.id);
  const { data: reps } = ids.length ? await createAdminClient().from("schedule_reporters").select("schedule_id, handle").in("schedule_id", ids) : { data: [] };
  const repOf = new Map((reps ?? []).map((r) => [r.schedule_id, r.handle]));
  return (data ?? []).map(({ schedule_tags, ...s }) => ({
    ...s,
    tags: schedule_tags.flatMap((st) => (st.tags ? [st.tags.name] : [])),
    reporter: repOf.get(s.id) ?? null,
  }));
}

async function knownTags(): Promise<string[]> {
  const supabase = await createOperatorClient();
  const { data } = await supabase.from("tags").select("name").in("kind", ["work", "character"]);
  return (data ?? []).map((t) => t.name);
}

/** 붙여넣은 글들(글마다 텍스트) → 같은 상품끼리 묶고 이미 있는 일정과 맞춘 후보 */
export async function analyzeImport(texts: string[], reporterRaw: string): Promise<{ items: ImportItem[]; reporter: string | null; error?: string }> {
  await requireAdmin();
  const reporter = reporterRaw.trim() ? normalizeThreadsHandle(reporterRaw) : null;
  if (reporterRaw.trim() && !reporter) return { items: [], reporter: null, error: "제보자 스레드 아이디를 확인해 주세요" };
  if (texts.join("").length > 200_000) return { items: [], reporter, error: "한 번에 너무 많아요. 나눠서 붙여넣어 주세요" };
  const [existing, tags] = await Promise.all([loadExisting(), knownTags()]);
  return { items: planImport(texts.slice(0, 200), tags, existing, reporter), reporter };
}

export type ImportDecision = { draft: PasteDraft; action: ImportAction; matchId: number | null };
export type ImportResult = { title: string; action: ImportAction; id: number | null; ok: boolean; message: string };

async function addTags(supabase: Awaited<ReturnType<typeof createOperatorClient>>, scheduleId: number, names: string[]) {
  if (!names.length) return;
  const { data: tags } = await supabase.from("tags").select("id").in("name", names);
  const rows = (tags ?? []).map((t) => ({ schedule_id: scheduleId, tag_id: t.id }));
  if (rows.length) await supabase.from("schedule_tags").upsert(rows, { onConflict: "schedule_id,tag_id", ignoreDuplicates: true });
}

export async function applyImport(decisions: ImportDecision[], reporter: string | null): Promise<ImportResult[]> {
  await requireAdmin();
  const supabase = await createOperatorClient();
  const existing = await loadExisting();
  const results: ImportResult[] = [];
  for (const { draft, action, matchId } of decisions.slice(0, 100)) {
    if (action === "skip") continue;
    if (action === "update" && matchId) {
      const e = existing.find((x) => x.id === matchId);
      if (!e) {
        results.push({ title: draft.title, action, id: matchId, ok: false, message: "고칠 일정을 찾지 못했어요" });
        continue;
      }
      const plan = planUpdate(e, draft, reporter);
      if (Object.keys(plan.patch).length) {
        const { error } = await supabase.from("schedules").update(plan.patch as TablesUpdate<"schedules">).eq("id", e.id);
        if (error) {
          results.push({ title: e.title, action, id: e.id, ok: false, message: "고치지 못했어요" });
          continue;
        }
      }
      await addTags(supabase, e.id, plan.addTags);
      if (plan.setReporter) await setScheduleReporter(e.id, reporter);
      results.push({ title: e.title, action, id: e.id, ok: true, message: plan.changes.join(" · ") || "바뀐 내용 없음" });
      continue;
    }
    if (!draft.startsOn && !draft.month) {
      results.push({ title: draft.title, action, id: null, ok: false, message: "날짜가 없어 만들지 않았어요" });
      continue;
    }
    // 새 일정: 숨김 초안으로 만든다(사진을 넣고 확인한 뒤 공개)
    const { data, error } = await supabase
      .from("schedules")
      .insert({
        kind: "release",
        title: draft.title.slice(0, 100),
        ...dateColumns(draft),
        note: draft.note,
        source_url: draft.sourceUrl || null,
        image_credit: draft.imageCredit || null,
        image_paths: [],
        author_id: await operatorMemberId(),
        status: "hidden",
        published_at: null,
      })
      .select("id")
      .single();
    if (error || !data) {
      results.push({ title: draft.title, action, id: null, ok: false, message: "만들지 못했어요" });
      continue;
    }
    await addTags(supabase, data.id, draft.tags);
    if (reporter) await setScheduleReporter(data.id, reporter);
    results.push({ title: draft.title, action, id: data.id, ok: true, message: "숨김 초안으로 만들었어요" });
  }
  updateTag(CONTENT_TAG);
  refresh();
  return results;
}
