"use server";

// 찾는 작품이 없을 때 회원이 바로 작품 태그를 더한다(운영자 승인 없이). 운영자는 관리 > 태그에서 나중에 다듬는다.
// 회원은 tags에 직접 쓸 수 없어서, 여기서 확인한 뒤 관리 키로 넣는다:
//   로그인한 회원만, 정지된 회원은 안 됨, 이름 2~30자, 하루 10개까지,
//   이미 있는 작품(이름·같은 말이 같으면)이면 새로 만들지 않고 그 작품을 돌려준다.
import { updateTag } from "next/cache";
import { getViewer } from "@/lib/member";
import { createAdminClient } from "@/lib/supabase/admin";
import { CONTENT_TAG } from "@/lib/supabase/public";

const PER_DAY = 10;
const keyOf = (s: string) => s.toLowerCase().replace(/[\s·:!！?？~\-_.,'"「」『』《》<>()]/g, "");

export type AddWorkResult = { ok: true; name: string; created: boolean } | { ok: false; message: string };

export async function addWorkTag(rawName: string): Promise<AddWorkResult> {
  const viewer = await getViewer();
  if (!viewer?.profile) return { ok: false, message: "로그인한 회원만 작품을 더할 수 있어요" };
  if (viewer.profile.banned) return { ok: false, message: "이용이 정지된 계정이에요" };
  const name = rawName.replace(/\s+/g, " ").trim();
  if (keyOf(name).length < 2) return { ok: false, message: "작품 이름을 두 글자 이상 적어 주세요" };
  if (name.length > 30) return { ok: false, message: "작품 이름은 30자까지 쓸 수 있어요" };
  if (/https?:|www\.|[<>{}]/i.test(name)) return { ok: false, message: "작품 이름만 적어 주세요" };

  const admin = createAdminClient();
  // 같은 작품이 이미 있으면(이름·같은 말 비교) 그 작품을 쓴다
  const { data: tags } = await admin.from("tags").select("name, kind, aliases");
  const key = keyOf(name);
  const same = (tags ?? []).find((t) => [t.name, ...(t.aliases ?? [])].some((n) => keyOf(n) === key));
  if (same) {
    if (same.kind === "work") return { ok: true, name: same.name, created: false };
    return { ok: false, message: `‘${same.name}’은(는) 캐릭터 등 다른 종류로 이미 있어요. 작품 이름으로 찾아 주세요` };
  }

  const since = new Date(Date.now() - 86_400_000).toISOString();
  // 운영자 본인 회원 계정(profiles.is_operator)은 하루 개수 제한을 받지 않는다
  const [{ count }, { data: me }] = await Promise.all([
    admin.from("tags").select("id", { count: "exact", head: true }).eq("created_by", viewer.id).gte("created_at", since),
    admin.from("profiles").select("is_operator").eq("id", viewer.id).maybeSingle(),
  ]);
  if (!me?.is_operator && (count ?? 0) >= PER_DAY) return { ok: false, message: `작품은 하루에 ${PER_DAY}개까지 더할 수 있어요` };

  const { error } = await admin.from("tags").insert({ name, kind: "work", created_by: viewer.id });
  if (error) {
    if (error.code === "23505") return { ok: true, name, created: false };
    return { ok: false, message: "작품을 더하지 못했어요. 잠시 후 다시 해 주세요" };
  }
  // 예전 방식으로 남아 있던 같은 이름의 추가 요청은 닫는다
  await admin.from("work_requests").update({ resolved_at: new Date().toISOString() }).eq("name", name).is("resolved_at", null);
  updateTag(CONTENT_TAG);
  return { ok: true, name, created: true };
}
