// 일정 제보자 스레드 아이디(public.schedule_reporters). 공개로 읽히지 않는 표라 서버에서 관리 권한으로만 읽고 쓴다.
// 부르기 전에 권한(관리자 또는 운영자 회원 계정, 자기 일정)을 확인해야 한다.
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { allRows } from "@/lib/supabase/all-rows";

export async function getScheduleReporter(scheduleId: number): Promise<string | null> {
  const { data } = await createAdminClient().from("schedule_reporters").select("handle").eq("schedule_id", scheduleId).maybeSingle();
  return data?.handle ?? null;
}

/** 아이디가 있으면 넣거나 바꾸고, 없으면 지운다 */
export async function setScheduleReporter(scheduleId: number, handle: string | null): Promise<void> {
  const admin = createAdminClient();
  if (handle) await admin.from("schedule_reporters").upsert({ schedule_id: scheduleId, handle });
  else await admin.from("schedule_reporters").delete().eq("schedule_id", scheduleId);
}

/** 이 스레드 아이디로 제보된 일정 번호들(인증한 회원 본인의 내 정보에서만 쓴다) */
export async function reportedScheduleIds(handle: string): Promise<number[]> {
  const admin = createAdminClient();
  const data = await allRows((from, to) =>
    admin.from("schedule_reporters").select("schedule_id").eq("handle", handle.toLowerCase()).order("schedule_id").range(from, to),
  );
  return data.map((r) => r.schedule_id);
}

/**
 * 이 일정을 제보한 회원인지(스레드 인증한 아이디가 제보자 아이디와 같은지). 제보자는 고칠 수만 있고 지우거나 숨길 수는 없다.
 * 고치면 고치기 전 내용이 schedule_revisions에 남고 운영자 할 일에 뜬다.
 */
export async function isScheduleReporter(threadsHandle: string | null | undefined, scheduleId: number): Promise<boolean> {
  if (!threadsHandle) return false;
  const handle = await getScheduleReporter(scheduleId);
  return !!handle && handle === threadsHandle.toLowerCase();
}

/** 제보자가 고치기 전 내용을 남긴다 */
export async function saveRevision(scheduleId: number, editorId: string, before: Record<string, unknown>): Promise<void> {
  await createAdminClient()
    .from("schedule_revisions")
    .insert({ schedule_id: scheduleId, editor_id: editorId, before: before as never });
}
