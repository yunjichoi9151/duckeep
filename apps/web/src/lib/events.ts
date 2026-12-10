// 방문·클릭·검색 기록. 사람을 알아볼 수 있는 값(IP·기기·쿠키)은 남기지 않는다(/privacy 참고).
// 시크릿 키가 없으면(로컬 개발 초기 등) 조용히 건너뛴다. 기록이 실패해도 화면은 그대로 동작해야 한다.
import "server-only";
import type { TablesInsert } from "@duckeep/shared";
import { createAdminClient } from "@/lib/supabase/admin";

// 같은 기록이 아주 짧은 사이에 두 번 들어오면(화면이 두 번 그려지거나 브라우저가 두 번 보냄) 한 번만 센다.
// 사람을 구분하지 않으므로 내용(종류·게시물·아이템·검색어·유입)이 같은 것끼리만 비교한다.
const DEDUPE_MS = 3000;
const recent = new Map<string, number>();

function isDuplicate(event: TablesInsert<"events">): boolean {
  const key = [event.kind, event.post_id ?? "", event.item_id ?? "", event.query ?? "", event.source ?? ""].join("|");
  const now = Date.now();
  for (const [k, t] of recent) if (now - t > DEDUPE_MS) recent.delete(k);
  if (recent.has(key)) return true;
  recent.set(key, now);
  return false;
}

export async function logEvent(event: TablesInsert<"events">) {
  if (!process.env.SUPABASE_SECRET_KEY) return;
  if (isDuplicate(event)) return;
  try {
    await createAdminClient().from("events").insert(event);
  } catch {
    // 기록 실패는 무시한다
  }
}
