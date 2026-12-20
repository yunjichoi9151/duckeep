// 방문·클릭 기록. 브라우저 코드(components/post/track.ts)가 보낸다.
// 받는 값은 게시물·아이템·장소 번호, 처음 본 화면 종류, 유입 경로뿐이고 IP·기기 정보는 저장하지 않는다.
import { after } from "next/server";
import { EVENT_PAGES, type EventPage, type EventSource, type TablesInsert } from "@duckeep/shared";
import { isOwnerRequest, logEvent } from "@/lib/events";
import { createPublicClient } from "@/lib/supabase/public";

const SOURCES: EventSource[] = ["threads", "instagram", "direct", "other", "app"];
const isId = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v > 0;
const isPage = (v: unknown): v is EventPage => EVENT_PAGES.includes(v as EventPage);

function toEvent(body: Record<string, unknown>, source: EventSource): TablesInsert<"events"> | null {
  const { kind, postId, itemId, placeId, scheduleId, page, tag, bragId, market, query } = body;
  const schedule_id = isId(scheduleId) ? scheduleId : null;
  if (kind === "view" && isId(postId)) return { kind, post_id: postId, source };
  if (kind === "view" && schedule_id) return { kind, schedule_id, source };
  if (kind === "click" && isId(postId) && isId(itemId)) return { kind, post_id: postId, item_id: itemId, source };
  if (kind === "click" && schedule_id) return { kind, schedule_id, source };
  if (kind === "visit" && isPage(page)) return { kind, page, source };
  if (kind === "route" && isId(placeId)) return { kind, place_id: placeId, schedule_id, source };
  if (kind === "save" && (isId(postId) || schedule_id)) return { kind, post_id: isId(postId) ? postId : null, schedule_id, source };
  if (kind === "calendar" && schedule_id) return { kind, schedule_id, source };
  if (kind === "favorite" && typeof tag === "string" && tag.length <= 30) return { kind, query: tag, source };
  // 굿즈 자랑 찾아보기에서 메루카링·번개장터를 누름. 검색한 단어도 남긴다(어떤 굿즈를 찾는지)
  if (kind === "market" && isId(bragId) && (market === "mercaring" || market === "bunjang") && typeof query === "string")
    return { kind, brag_id: bragId, market, query: query.trim().slice(0, 100) || null, source };
  return null;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  const data = (body ?? {}) as Record<string, unknown>;
  const source = SOURCES.includes(data.source as EventSource) ? (data.source as EventSource) : "other";
  const event = toEvent(data, source);
  if (!event) return new Response(null, { status: 400 });
  // 운영자 자신의 방문은 세지 않는다
  if (await isOwnerRequest()) return new Response(null, { status: 204 });
  after(async () => {
    // 즐겨찾기는 태그 이름으로 오므로 태그 번호를 찾아 함께 남긴다(통계의 최애별 집계)
    if (event.kind === "favorite" && event.query) {
      const { data } = await createPublicClient().from("tags").select("id").eq("name", event.query).maybeSingle();
      if (!data) return;
      event.tag_id = data.id;
    }
    await logEvent(event);
  });
  return new Response(null, { status: 204 });
}
