// 방문·클릭·검색 기록. 사람을 알아볼 수 있는 값(IP·기기·쿠키)은 남기지 않는다(/privacy 참고).
// 기록이 실패해도 화면은 그대로 동작해야 한다.
import "server-only";
import { cookies } from "next/headers";
import type { TablesInsert } from "@duckeep/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdmin } from "@/lib/supabase/server";

/**
 * 실제 사이트(운영 배포)에서만 기록한다. 운영 배포 환경변수에만 RECORD_EVENTS=true를 넣는다.
 * 맥에서 켜는 개발 서버와 미리보기·시험 배포도 같은 DB를 쓰므로, 거기서 남은 기록이 실제 방문자 숫자에 섞이지 않게 한다.
 */
export function isRecording(): boolean {
  if (!process.env.SUPABASE_SECRET_KEY) return false;
  return process.env.RECORD_EVENTS === "true";
}

/**
 * 운영자가 보낸 요청인지. 회원도 로그인하므로, 로그인 토큰의 운영자 표시(app_metadata.role)를 서명까지 확인한다.
 * 로그인 쿠키가 아예 없으면 확인 없이 바로 false. 서버 컴포넌트의 after() 안에서는 쿠키를 못 읽으므로 그 전에 부른다.
 */
export async function isOwnerRequest(): Promise<boolean> {
  const hasAuth = (await cookies()).getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));
  if (!hasAuth) return false;
  return (await getAdmin()) !== null;
}

// 같은 기록이 아주 짧은 사이에 두 번 들어오면(화면이 두 번 그려지거나 브라우저가 두 번 보냄) 한 번만 센다.
// 사람을 구분하지 않으므로 내용이 같은 것끼리만 비교한다.
const DEDUPE_MS = 3000;
const recent = new Map<string, number>();

function isDuplicate(event: TablesInsert<"events">): boolean {
  const key = [event.kind, event.post_id, event.item_id, event.place_id, event.page, event.query, event.source]
    .map((v) => v ?? "")
    .join("|");
  const now = Date.now();
  for (const [k, t] of recent) if (now - t > DEDUPE_MS) recent.delete(k);
  if (recent.has(key)) return true;
  recent.set(key, now);
  return false;
}

export async function logEvent(event: TablesInsert<"events">) {
  if (!isRecording()) return;
  if (isDuplicate(event)) return;
  try {
    await createAdminClient().from("events").insert(event);
  } catch {
    // 기록 실패는 무시한다
  }
}
