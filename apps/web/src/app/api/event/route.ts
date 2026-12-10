// 방문·클릭 기록. 게시물 페이지의 브라우저 코드(track.ts)가 보낸다.
// 받는 값은 게시물·아이템 번호와 유입 경로뿐이고, IP·기기 정보는 저장하지 않는다.
import { after } from "next/server";
import type { EventSource } from "@duckeep/shared";
import { logEvent } from "@/lib/events";

const SOURCES: EventSource[] = ["threads", "instagram", "direct", "other"];
const isId = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v > 0;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  const { kind, postId, itemId, source } = (body ?? {}) as Record<string, unknown>;
  if ((kind !== "view" && kind !== "click") || !isId(postId) || (kind === "click" && !isId(itemId))) {
    return new Response(null, { status: 400 });
  }
  const safeSource = SOURCES.includes(source as EventSource) ? (source as EventSource) : "other";
  after(() =>
    logEvent({ kind, post_id: postId, item_id: kind === "click" ? (itemId as number) : null, source: safeSource }),
  );
  return new Response(null, { status: 204 });
}
