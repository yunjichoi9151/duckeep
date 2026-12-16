// 웹 알림 보내기(서버 전용). 기기별 알림 주소(push_subscriptions)로 web-push 표준 방식으로 보낸다.
// 브라우저가 "이 주소는 끝났다"(404·410)고 답하면 그 기기는 지운다.
import "server-only";
import webpush from "web-push";
import { PUSH_PUBLIC_KEY, type PushPayload } from "@/lib/push-config";
import { createAdminClient } from "@/lib/supabase/admin";

let ready: boolean | null = null;

/** VAPID 키가 다 있으면 설정하고 true */
function setup(): boolean {
  if (ready !== null) return ready;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!PUSH_PUBLIC_KEY || !privateKey) return (ready = false);
  // 연락처: 알림 서버(애플·구글 등)가 문제 있을 때 연락하는 곳. 사이트의 문의 페이지를 쓴다(이메일을 드러내지 않도록)
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "https://www.duckeep.com/contact", PUSH_PUBLIC_KEY, privateKey);
  return (ready = true);
}

export type PushTarget = { id: number; endpoint: string; p256dh: string; auth: string };

/** 여러 기기에 같은 알림을 보낸다. 보낸 기기 수를 돌려준다 */
export async function sendPush(targets: PushTarget[], payload: PushPayload): Promise<number> {
  if (!setup() || targets.length === 0) return 0;
  const admin = createAdminClient();
  const gone: number[] = [];
  const sent: number[] = [];
  await Promise.all(
    targets.map(async (t) => {
      try {
        await webpush.sendNotification(
          { endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth } },
          JSON.stringify(payload),
          // 하루가 지나면 의미 없는 알림이라 그 안에 못 받으면 버린다. urgency high: 잠자는 폰도 깨운다
          { TTL: 60 * 60 * 12, urgency: "high" },
        );
        sent.push(t.id);
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) gone.push(t.id);
      }
    }),
  );
  if (gone.length) await admin.from("push_subscriptions").delete().in("id", gone);
  if (sent.length) await admin.from("push_subscriptions").update({ last_sent_at: new Date().toISOString() }).in("id", sent);
  return sent.length;
}
