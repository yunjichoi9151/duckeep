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

// ───────── 남은 크레딧 추정 ─────────
// 일반 API 키로는 Anthropic 잔액을 읽을 수 없어서, 운영자가 적어 둔 Console 잔액에서 그 뒤 호출 비용을 뺀다.
// 같은 Anthropic 조직을 다른 곳에서도 쓰면 그만큼은 안 잡히는 추정치다.

/** Haiku 5.5 가격(USD, 100만 토큰당). 프롬프트가 10만 토큰 이하일 때. 모델·가격이 바뀌면 같이 고친다 */
const PRICE = { input: 0.1, output: 0.5 };

/** 남은 크레딧이 이보다 적으면 대시보드에 알린다: 적어 둔 잔액의 20% 또는 1달러 */
const LOW_RATIO = 0.2;
const LOW_USD = 1;

export type AiUsage = { input_tokens?: number; output_tokens?: number } | undefined;

/** AI 호출 한 번의 토큰·추정 비용을 남긴다. 실패해도 본 기능은 그대로 */
export async function recordAiUsage(kind: "poster" | "goods", usage: AiUsage) {
  const input = usage?.input_tokens ?? 0;
  const output = usage?.output_tokens ?? 0;
  if (!input && !output) return;
  const cost = (input * PRICE.input + output * PRICE.output) / 1_000_000;
  try {
    await createAdminClient().from("ai_usage").insert({ kind, input_tokens: input, output_tokens: output, cost_usd: cost });
  } catch {
    // 기록만 못 남긴 것
  }
}

export type AiCredit = { credit: number; at: string; spent: number; remaining: number; low: boolean; monthSpent: number };

/** 적어 둔 잔액과 그 뒤 쓴 비용. 잔액을 아직 안 적었으면 credit 없이 이번 달 비용만 */
export async function getAiCredit(): Promise<AiCredit | { credit: null; monthSpent: number }> {
  const admin = createAdminClient();
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const [{ data: status }, { data: month }] = await Promise.all([
    admin.from("ai_status").select("credit_usd, credit_at").eq("id", true).maybeSingle(),
    admin.rpc("ai_spent_since", { since: monthStart.toISOString() }),
  ]);
  const monthSpent = Number(month ?? 0);
  if (status?.credit_usd == null || !status.credit_at) return { credit: null, monthSpent };
  const { data: since } = await admin.rpc("ai_spent_since", { since: status.credit_at });
  const credit = Number(status.credit_usd);
  const spent = Number(since ?? 0);
  const remaining = Math.max(0, credit - spent);
  return { credit, at: status.credit_at, spent, remaining, low: remaining < Math.max(credit * LOW_RATIO, LOW_USD), monthSpent };
}

/** Console 잔액을 새로 적는다(충전했을 때). 이 시각부터 다시 뺀다 */
export async function setAiCredit(usd: number) {
  await createAdminClient().from("ai_status").update({ credit_usd: usd, credit_at: new Date().toISOString() }).eq("id", true);
}
