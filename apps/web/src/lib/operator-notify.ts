// 운영자에게 바로 알리기(서버 전용): 새 문의·새 신고가 들어오면 운영자 본인의 회원 계정(profiles.is_operator)으로
// 알림함에 남기고, 알림을 켠 기기에는 웹 알림도 보낸다. 메일을 따로 확인하지 않아도 휴대폰·PC로 알 수 있게.
// 알림이 실패해도 문의·신고 저장은 그대로 끝나야 하므로 오류는 삼킨다.
import "server-only";
import { sendPush } from "@/lib/push";
import type { PushPayload } from "@/lib/push-config";
import { createAdminClient } from "@/lib/supabase/admin";

export async function notifyOperators(payload: PushPayload): Promise<void> {
  try {
    const admin = createAdminClient();
    const { data: ops } = await admin.from("profiles").select("id").eq("is_operator", true);
    const ids = (ops ?? []).map((o) => o.id);
    if (!ids.length) return;
    await admin
      .from("notifications")
      .insert(ids.map((user_id) => ({ user_id, title: payload.title.slice(0, 100), body: payload.body.slice(0, 1000), url: payload.url ?? "/", kind: "operator" })));
    const { data: subs } = await admin.from("push_subscriptions").select("id, endpoint, p256dh, auth").in("user_id", ids);
    await sendPush(subs ?? [], payload);
  } catch (e) {
    console.error("[notifyOperators]", e);
  }
}
