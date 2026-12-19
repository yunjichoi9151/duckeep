// Supabase 예약 작업이 부르는 주소: ?task=briefing(매일 9시) | soon(5분마다) | fresh(5분마다, 새 일정) | reaction(매일 20시, 내 글 반응).
// Authorization: Bearer <PUSH_CRON_SECRET>. 같은 값을 Supabase Vault의 push_cron_secret에 둔다(docs/notifications.md)
import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { PUSH_ENABLED } from "@/lib/push-config";
import { runBriefing, runFresh, runReactions, runSoon } from "@/lib/push-plan";

function authorized(request: NextRequest): boolean {
  const secret = process.env.PUSH_CRON_SECRET;
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret || secret.length < 32) return false;
  const a = Buffer.from(secret);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!PUSH_ENABLED) return NextResponse.json({ skipped: "off" });
  const task = request.nextUrl.searchParams.get("task");
  if (task === "briefing") return NextResponse.json(await runBriefing());
  if (task === "soon") return NextResponse.json(await runSoon());
  if (task === "fresh") return NextResponse.json(await runFresh());
  if (task === "reaction") return NextResponse.json(await runReactions());
  return NextResponse.json({ error: "task" }, { status: 400 });
}
