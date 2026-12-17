"use server";

// 자랑글 올리기·지우기. 사진은 브라우저가 먼저 brags 버킷의 자기 폴더에 올리고, 여기서는 경로만 받는다.
// DB가 한 번 더 막는다: 자기 폴더 사진만, 하루 5개, 가려진 글은 다시 공개 불가.
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { linkProblem } from "@duckeep/shared";
import { getViewer } from "@/lib/member";
import { CONTENT_TAG } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { japaneseName, mercariQuery } from "@/lib/goods-ja";

const PICK_CATEGORY_IDS = ["display", "storage", "deco", "outing"];

export async function createBrag(input: {
  photoPaths: string[];
  body: string;
  tags: string[];
  linkUrl?: string;
  nameKo?: string;
  /** 추천템이면 "pick": 분류와 이름이 꼭 있어야 하고 가격은 선택 */
  kind?: "brag" | "pick";
  category?: string;
  price?: string;
}) {
  const viewer = await getViewer();
  if (!viewer?.profile) return { ok: false, message: "회원만 올릴 수 있어요" };
  if (viewer.profile.banned) return { ok: false, message: "이용이 정지된 계정이에요" };
  const photos = input.photoPaths.filter((p) => typeof p === "string" && p.startsWith(`${viewer.id}/`)).slice(0, 4);
  if (!photos.length) return { ok: false, message: "사진을 한 장 이상 올려 주세요" };
  const body = input.body.trim();
  if (body.length > 500) return { ok: false, message: "글은 500자까지 쓸 수 있어요" };

  // 보관템·굿즈 구매처 링크 하나. 내 수익이 되는 제휴 링크는 받지 않는다
  const link = (input.linkUrl ?? "").trim();
  let linkUrl: string | null = null;
  if (link) {
    try {
      const u = new URL(link);
      if (u.protocol !== "https:" || link.length > 500) throw new Error();
      linkUrl = u.toString();
    } catch {
      return { ok: false, message: "링크는 https://로 시작하는 주소를 넣어 주세요" };
    }
    const problem = linkProblem(linkUrl);
    if (problem) return { ok: false, message: problem };
  }

  // 굿즈 이름(찾아보기 버튼용). 그대로 번개장터 검색에, 일본어로 만든 검색어는 메루카리(메루카링) 검색에 쓴다
  const nameKo = (input.nameKo ?? "").trim().replace(/\s+/g, " ") || null;
  if (nameKo && nameKo.length > 60) return { ok: false, message: "굿즈 이름은 60자까지 쓸 수 있어요" };

  const isPick = input.kind === "pick";

  // 작품은 꼭 하나 이상(작품 화면·관심 작품 알림에 쓰인다)
  const supabase = await createClient();
  const names = input.tags.filter((t) => typeof t === "string").slice(0, 10);
  const { data: tagRows } = names.length
    ? await supabase.from("tags").select("id, aliases").in("name", names).in("kind", ["work", "character"])
    : { data: [] };
  if (!tagRows?.length) return { ok: false, message: "작품을 골라 주세요" };
  // 메루카리 검색어: 일본어 이름을 따로 받지 않고, 작품의 일본어 이름 + 굿즈 종류로 만든다(lib/goods-ja.ts)
  const workJa = tagRows.map((t) => japaneseName(t.aliases)).find(Boolean) ?? null;
  const nameJa = !isPick && nameKo ? mercariQuery(nameKo, workJa) : null;
  let category: string | null = null;
  let price: number | null = null;
  if (isPick) {
    if (!nameKo) return { ok: false, message: "추천템 이름을 적어 주세요" };
    if (!PICK_CATEGORY_IDS.includes(input.category ?? "")) return { ok: false, message: "분류를 골라 주세요" };
    category = input.category!;
    const raw = (input.price ?? "").replace(/[,\s원]/g, "");
    if (raw) {
      price = Number(raw);
      if (!Number.isInteger(price) || price < 0 || price > 10_000_000) return { ok: false, message: "가격은 숫자로 적어 주세요" };
    }
  }

  const { data, error } = await supabase
    .from("brags")
    .insert({
      author_id: viewer.id,
      photo_paths: photos,
      body,
      link_url: linkUrl,
      name_ko: nameKo,
      name_ja: nameJa,
      kind: isPick ? "pick" : "brag",
      category,
      price,
    })
    .select("id")
    .single();
  if (error?.message.includes("하루에")) return { ok: false, message: error.message };
  if (error || !data) return { ok: false, message: "올리지 못했어요. 잠시 후 다시 시도해 주세요" };

  await supabase.from("brag_tags").insert(tagRows.map((t) => ({ brag_id: data.id, tag_id: t.id })));
  updateTag(CONTENT_TAG);
  redirect(isPick ? `/recommend/${data.id}` : `/brag/${data.id}`);
}

export async function deleteBrag(id: number) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  const supabase = await createClient();
  const { data: brag } = await supabase.from("brags").select("author_id, photo_paths").eq("id", id).maybeSingle();
  if (!brag || (brag.author_id !== viewer.id && !viewer.isAdmin)) throw new Error("지울 수 있는 글이 아니에요");
  const { error } = await supabase.from("brags").delete().eq("id", id);
  if (error) throw new Error("지우지 못했어요");
  await supabase.storage.from("brags").remove(brag.photo_paths);
  updateTag(CONTENT_TAG);
  refresh();
  redirect(viewer.isAdmin && brag.author_id !== viewer.id ? "/admin/reports" : "/me");
}
