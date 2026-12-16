// 이 기기로 시험 알림 한 통. 알림을 켠 직후 잘 오는지 확인하는 용도. 내 기기 주소로만 보낸다
import { NextResponse, type NextRequest } from "next/server";
import { getViewer } from "@/lib/member";
import { sendPush } from "@/lib/push";
import { PUSH_ENABLED } from "@/lib/push-config";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  if (!PUSH_ENABLED) return NextResponse.json({ error: "off" }, { status: 404 });
  const viewer = await getViewer();
  if (!viewer?.profile) return NextResponse.json({ error: "login" }, { status: 401 });
  let body: { endpoint?: unknown } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (typeof body.endpoint !== "string") return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const { data } = await createAdminClient()
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("user_id", viewer.id)
    .eq("endpoint", body.endpoint);
  const sent = await sendPush(data ?? [], {
    title: "덕킵 알림이 켜졌어요",
    body: "관심 작품·저장한 일정이 있는 날 아침 9시에 브리핑을, 시작 시각이 있는 일정은 10분 전에 알려 드릴게요.",
    url: "/notifications",
    tag: "test",
  });
  return NextResponse.json({ sent }, { status: sent ? 200 : 502 });
}
