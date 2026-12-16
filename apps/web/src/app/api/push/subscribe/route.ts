// 이 기기 알림 켜기(POST)·끄기(DELETE). 가입을 마친 회원만. 기기 알림 주소는 서버 비밀 키로만 저장한다.
// 같은 기기(같은 주소)로 다른 계정이 켜면 그 계정으로 옮긴다.
import { NextResponse, type NextRequest } from "next/server";
import { getViewer } from "@/lib/member";
import { PUSH_ENABLED, type PushDevice } from "@/lib/push-config";
import { createAdminClient } from "@/lib/supabase/admin";

const DEVICES: PushDevice[] = ["android", "ios", "desktop", "other"];
const isStr = (v: unknown, max: number): v is string => typeof v === "string" && v.length > 0 && v.length <= max;

async function member() {
  if (!PUSH_ENABLED) return null;
  const viewer = await getViewer();
  return viewer?.profile && !viewer.profile.banned ? viewer : null;
}

export async function POST(request: NextRequest) {
  const viewer = await member();
  if (!viewer) return NextResponse.json({ error: "login" }, { status: 401 });
  let body: { subscription?: { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }; device?: unknown } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const endpoint = body.subscription?.endpoint;
  const p256dh = body.subscription?.keys?.p256dh;
  const auth = body.subscription?.keys?.auth;
  if (!isStr(endpoint, 1000) || !endpoint.startsWith("https://") || !isStr(p256dh, 200) || !isStr(auth, 100)) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const device = DEVICES.includes(body.device as PushDevice) ? (body.device as PushDevice) : "other";
  const admin = createAdminClient();
  // 한 사람이 기기를 너무 많이 묶지 않도록(바꾼 폰·브라우저가 쌓이는 정도는 괜찮다)
  const { count } = await admin.from("push_subscriptions").select("id", { count: "exact", head: true }).eq("user_id", viewer.id);
  if ((count ?? 0) >= 10) {
    const { data: oldest } = await admin
      .from("push_subscriptions")
      .select("id")
      .eq("user_id", viewer.id)
      .order("created_at", { ascending: true })
      .limit(1);
    if (oldest?.[0]) await admin.from("push_subscriptions").delete().eq("id", oldest[0].id);
  }
  const { error } = await admin
    .from("push_subscriptions")
    .upsert({ user_id: viewer.id, endpoint, p256dh, auth, device }, { onConflict: "endpoint" });
  if (error) return NextResponse.json({ error: "save" }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const viewer = await member();
  if (!viewer) return NextResponse.json({ error: "login" }, { status: 401 });
  let body: { endpoint?: unknown } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (!isStr(body.endpoint, 1000)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  await createAdminClient().from("push_subscriptions").delete().eq("user_id", viewer.id).eq("endpoint", body.endpoint);
  return NextResponse.json({ ok: true });
}
