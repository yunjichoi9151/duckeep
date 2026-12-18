// AI(Anthropic API)를 지금 쓸 수 있는지. 키가 틀렸거나 만료됐을 때, 크레딧이 다 됐거나 한도에 닿았을 때는
// 같은 요청을 계속 보내도 실패하므로 잠시 멈추고(포스터로 채우기 버튼을 숨긴다), 관리자 대시보드에 알린다.
// 상태는 DB(ai_status 한 줄)에 둔다. 서버가 여러 대로 떠도 같은 상태를 본다.
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type AiFailReason = "key" | "credit" | "limit";

/** 멈춰 두는 시간. 한도(429)는 금방 풀릴 수 있어 짧게 */
const PAUSE_MS: Record<AiFailReason, number> = { key: 60 * 60_000, credit: 60 * 60_000, limit: 10 * 60_000 };

export const AI_FAIL_LABEL: Record<AiFailReason, string> = {
  key: "API 키가 틀렸거나 만료됐어요",
  credit: "크레딧이 다 됐거나 월 사용 한도에 닿았어요",
  limit: "요청이 너무 많아 잠시 막혔어요",
};

/** 다시 보내도 소용없는 실패. 이걸 받으면 잠시 멈춘다 */
export class AiUnavailable extends Error {
  constructor(readonly reason: AiFailReason) {
    super(`ai unavailable: ${reason}`);
  }
}

/** Anthropic 응답이 실패일 때 이유를 가린다. 잠시 멈출 일이 아니면 null */
export async function classifyAiFailure(res: Response): Promise<AiFailReason | null> {
  if (res.status === 401 || res.status === 403) return "key";
  if (res.status === 402) return "credit";
  if (res.status === 429) return "limit";
  if (res.status === 400) {
    const body = await res.text().catch(() => "");
    // 잔액 부족("credit balance is too low")·직접 정한 월 한도("usage limits")는 400으로 온다
    if (/credit balance|usage limit|spend limit/i.test(body)) return "credit";
  }
  return null;
}

/** 지금 AI를 쓸 수 있는지(키가 있고, 멈춰 둔 상태가 아니면) */
export async function aiAvailable(): Promise<boolean> {
  if (!process.env.ANTHROPIC_API_KEY) return false;
  try {
    const { data } = await createAdminClient().from("ai_status").select("paused_until").eq("id", true).maybeSingle();
    return !data?.paused_until || new Date(data.paused_until).getTime() <= Date.now();
  } catch {
    return true;
  }
}

export async function pauseAi(reason: AiFailReason) {
  const now = Date.now();
  await createAdminClient()
    .from("ai_status")
    .upsert({ id: true, reason, failed_at: new Date(now).toISOString(), paused_until: new Date(now + PAUSE_MS[reason]).toISOString() });
}

/** 관리자 대시보드용. 최근 하루 안에 멈춘 적이 있으면 그 내용 */
export async function getAiAlert(): Promise<{ reason: AiFailReason; failedAt: string; paused: boolean } | null> {
  const { data } = await createAdminClient().from("ai_status").select("reason, failed_at, paused_until").eq("id", true).maybeSingle();
  if (!data?.failed_at || !data.reason) return null;
  if (Date.now() - new Date(data.failed_at).getTime() > 24 * 60 * 60_000) return null;
  const paused = !!data.paused_until && new Date(data.paused_until).getTime() > Date.now();
  return { reason: data.reason as AiFailReason, failedAt: data.failed_at, paused };
}

/** 운영자가 충전·키 교체 뒤 바로 다시 켤 때 */
export async function resumeAi() {
  await createAdminClient().from("ai_status").update({ paused_until: null, failed_at: null, reason: null }).eq("id", true);
}
