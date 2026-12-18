"use server";

// 회원의 작품 추가 요청 처리. 운영자만.
//   만들기: 같은 이름 태그가 있으면(정리 필요 태그면 작품으로 바꾸고) 쓰고, 없으면 작품 태그를 새로 만든다
//   닫기: 만들지 않고 요청만 닫는다(오타·이미 있는 작품의 다른 이름 등. 다른 이름이면 그 작품의 같은 말에 넣어 주세요)
// 같은 이름(띄어쓰기·대소문자만 다른 것 포함)의 열린 요청을 모두 닫는다.
import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { CONTENT_TAG } from "@/lib/supabase/public";
import { createOperatorClient } from "@/lib/supabase/server";

const key = (s: string) => s.trim().toLowerCase().replace(/\s+/g, "");

export async function decideWorkRequest(name: string, accept: boolean) {
  await requireAdmin();
  const supabase = await createOperatorClient();
  const clean = name.trim().slice(0, 30);
  if (!clean) throw new Error("이름이 없어요");

  if (accept) {
    const { data: found } = await supabase.from("tags").select("id, kind").eq("name", clean).maybeSingle();
    if (found) {
      if (found.kind === "other") {
        const { error } = await supabase.from("tags").update({ kind: "work" }).eq("id", found.id);
        if (error) throw new Error("작품으로 바꾸지 못했어요");
      }
    } else {
      const { error } = await supabase.from("tags").insert({ name: clean, kind: "work" });
      if (error) throw new Error("작품을 만들지 못했어요");
    }
  }

  const { data: open } = await supabase.from("work_requests").select("id, name").is("resolved_at", null).limit(500);
  const ids = (open ?? []).filter((r) => key(r.name) === key(clean)).map((r) => r.id);
  if (ids.length) {
    const { error } = await supabase.from("work_requests").update({ resolved_at: new Date().toISOString() }).in("id", ids);
    if (error) throw new Error("요청을 닫지 못했어요");
  }
  if (accept) updateTag(CONTENT_TAG);
  refresh();
}
