// 일정 제보자 스레드 아이디(public.schedule_reporters). 공개로 읽히지 않는 표라 서버에서 관리 권한으로만 읽고 쓴다.
// 부르기 전에 권한(관리자 또는 운영자 회원 계정, 자기 일정)을 확인해야 한다.
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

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
  const { data } = await createAdminClient().from("schedule_reporters").select("schedule_id").eq("handle", handle.toLowerCase()).limit(500);
  return (data ?? []).map((r) => r.schedule_id);
}
