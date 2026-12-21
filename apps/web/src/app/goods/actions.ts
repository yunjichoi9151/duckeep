"use server";

// 자랑글·추천템 올리기·고치기·지우기. 사진은 브라우저가 먼저 brags 버킷의 자기 폴더에 올리고, 여기서는 경로만 받는다.
// DB가 한 번 더 막는다: 자기 폴더 사진만, 하루 30개, 가려진 글은 다시 공개 불가.
import { normalizeWebUrl } from "@/lib/map-link";
import { refresh, revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { linkProblem } from "@duckeep/shared";
import { getViewer } from "@/lib/member";
import { CONTENT_TAG } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { japaneseName, mercariQuery } from "@/lib/goods-ja";
import { translateGoodsItems, translateGoodsWord } from "@/lib/poster-read";

const PICK_CATEGORY_IDS = ["display", "storage", "deco", "outing"];

type BragInput = {
  photoPaths: string[];
  body: string;
  tags: string[];
  linkUrl?: string;
  nameKo?: string;
  /** 굿즈 자랑: 사진 속 굿즈 이름들(최대 5개) */
  items?: string[];
  /** 추천템이면 "pick": 분류와 이름이 꼭 있어야 하고 가격은 선택 */
  kind?: "brag" | "pick";
  category?: string;
  price?: string;
};
type Fail = { ok: false; message: string };

/** 입력을 확인해 저장할 값과 작품 태그 id를 만든다(올리기·고치기 공용) */
type Item = { ko: string; ja: string[]; jaKo?: string[] };

async function prepare(input: BragInput, viewerId: string, before?: Item[]) {
  const photos = input.photoPaths.filter((p) => typeof p === "string" && p.startsWith(`${viewerId}/`)).slice(0, 4);
  if (!photos.length) return { ok: false, message: "사진을 한 장 이상 올려 주세요" } as Fail;
  const body = input.body.trim();
  if (body.length > 500) return { ok: false, message: "글은 500자까지 쓸 수 있어요" } as Fail;

  // 보관템·굿즈 구매처 링크 하나. 내 수익이 되는 제휴 링크는 받지 않는다
  const link = (input.linkUrl ?? "").trim();
  let linkUrl: string | null = null;
  if (link) {
    // "web.○○.com"처럼 https:// 없이 적어도 붙여서 받는다
    const normalized = normalizeWebUrl(link);
    if (!normalized || !normalized.startsWith("https:") || normalized.length > 500) {
      return { ok: false, message: "링크 주소를 확인해 주세요 (예: www.○○.com/…)" } as Fail;
    }
    linkUrl = normalized;
    const problem = linkProblem(linkUrl);
    if (problem) return { ok: false, message: problem } as Fail;
  }

  const isPick = input.kind === "pick";
  // 추천템은 이름 하나, 굿즈 자랑은 사진 속 굿즈 여러 개(최대 5개, 빈 칸·같은 이름은 뺀다)
  const itemNames = isPick
    ? []
    : [...new Set((input.items ?? []).map((n) => (typeof n === "string" ? n.trim().replace(/\s+/g, " ") : "")).filter(Boolean))].slice(0, 5);
  if (itemNames.some((n) => n.length > 60)) return { ok: false, message: "굿즈 이름은 60자까지 쓸 수 있어요" } as Fail;
  const nameKo = isPick ? (input.nameKo ?? "").trim().replace(/\s+/g, " ") || null : (itemNames[0] ?? null);
  if (nameKo && nameKo.length > 60) return { ok: false, message: "이름은 60자까지 쓸 수 있어요" } as Fail;

  // 작품은 꼭 하나 이상(작품 화면·관심 작품 알림에 쓰인다)
  const supabase = await createClient();
  const names = input.tags.filter((t) => typeof t === "string").slice(0, 10);
  const { data: tagRows } = names.length
    ? await supabase.from("tags").select("id, name, aliases").in("name", names).in("kind", ["work", "character"])
    : { data: [] };
  if (!tagRows?.length) return { ok: false, message: "작품을 골라 주세요" } as Fail;

  // 굿즈마다 메루카리 검색 단어(일본어). AI로 한 번에 옮긴다(캐릭터·특징까지, 0.1원 남짓).
  // AI를 못 쓰면: 예전에 있던 같은 이름이면 그 단어, 아니면 작품 일본어 이름 + 굿즈 종류 사전(lib/goods-ja.ts)
  const works = tagRows.map((t) => ({ ko: t.name, ja: japaneseName(t.aliases) }));
  const ai = itemNames.length ? await translateGoodsItems(itemNames, works) : null;
  // 굿즈마다 { ko: 한국어 이름, ja: 일본어 단어들, jaKo: 단어마다 한국어 뜻(찾아보기 창에서 단어 아래에 보여 준다) }
  const items: Item[] = itemNames.map((ko, i) => {
    const words = ai?.[i];
    if (words?.length) return { ko, ja: words.map((w) => w.ja), jaKo: words.map((w) => w.ko) };
    const old = before?.find((b) => b.ko === ko);
    if (old) return old;
    return { ko, ja: mercariQuery(ko, works.map((w) => w.ja).find(Boolean) ?? null)?.split(" ") ?? [] };
  });
  const nameJa = items[0]?.ja.length ? items[0].ja.join(" ") : null;

  let category: string | null = null;
  let price: number | null = null;
  if (isPick) {
    if (!nameKo) return { ok: false, message: "추천템 이름을 적어 주세요" } as Fail;
    if (!PICK_CATEGORY_IDS.includes(input.category ?? "")) return { ok: false, message: "분류를 골라 주세요" } as Fail;
    category = input.category!;
    const raw = (input.price ?? "").replace(/[,\s원]/g, "");
    if (raw) {
      price = Number(raw);
      if (!Number.isInteger(price) || price < 0 || price > 10_000_000) return { ok: false, message: "가격은 숫자로 적어 주세요" } as Fail;
    }
  }
  return {
    ok: true as const,
    isPick,
    tagIds: tagRows.map((t) => t.id),
    row: { photo_paths: photos, body, link_url: linkUrl, name_ko: nameKo, name_ja: nameJa, items, category, price },
  };
}

export async function createBrag(input: BragInput) {
  const viewer = await getViewer();
  if (!viewer?.profile) return { ok: false, message: "회원만 올릴 수 있어요" };
  if (viewer.profile.banned) return { ok: false, message: "이용이 정지된 계정이에요" };
  const p = await prepare(input, viewer.id);
  if (!p.ok) return p;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("brags")
    .insert({ author_id: viewer.id, kind: p.isPick ? "pick" : "brag", ...p.row })
    .select("id")
    .single();
  if (error?.message.includes("하루에")) return { ok: false, message: error.message };
  if (error || !data) return { ok: false, message: "올리지 못했어요. 잠시 후 다시 시도해 주세요" };

  await supabase.from("brag_tags").insert(p.tagIds.map((id) => ({ brag_id: data.id, tag_id: id })));
  updateTag(CONTENT_TAG);
  // 옮기기는 화면이 한다(서버 redirect는 다음 화면까지 그려 보내 응답이 길어진다). 내 정보 보관본도 버린다
  revalidatePath("/me");
  return { ok: true, to: p.isPick ? `/recommend/${data.id}` : `/goods/${data.id}` };
}

/** 자기 글 고치기. 종류(자랑·추천템)는 바꾸지 않는다. 빠진 사진은 저장소에서도 지운다 */
export async function updateBrag(id: number, input: BragInput) {
  const viewer = await getViewer();
  if (!viewer?.profile) return { ok: false, message: "회원만 고칠 수 있어요" };
  if (viewer.profile.banned) return { ok: false, message: "이용이 정지된 계정이에요" };
  const supabase = await createClient();
  const { data: before } = await supabase.from("brags").select("author_id, kind, photo_paths, items").eq("id", id).maybeSingle();
  if (!before || before.author_id !== viewer.id) return { ok: false, message: "고칠 수 있는 글이 아니에요" };
  const p = await prepare({ ...input, kind: before.kind === "pick" ? "pick" : "brag" }, viewer.id, before.items as Item[]);
  if (!p.ok) return p;

  const { error } = await supabase.from("brags").update(p.row).eq("id", id).eq("author_id", viewer.id);
  if (error) return { ok: false, message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요" };
  await supabase.from("brag_tags").delete().eq("brag_id", id);
  await supabase.from("brag_tags").insert(p.tagIds.map((tagId) => ({ brag_id: id, tag_id: tagId })));
  const dropped = before.photo_paths.filter((x) => !p.row.photo_paths.includes(x));
  if (dropped.length) await supabase.storage.from("brags").remove(dropped);
  updateTag(CONTENT_TAG);
  // 화면 쪽 보관본에 남은 이 글 화면도 버린다(옮겨 갔을 때 고치기 전 내용이 보이지 않게)
  const to = p.isPick ? `/recommend/${id}` : `/goods/${id}`;
  revalidatePath(to);
  return { ok: true, to };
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
  // 옮기기는 화면이 한다("삭제했어요"를 띄우고). 옮겨 갈 화면의 보관본도 버린다(지운 글이 남아 보이지 않게)
  const to = viewer.isAdmin && brag.author_id !== viewer.id ? "/admin/reports" : "/me";
  revalidatePath(to);
  return to;
}

// ───────── 찾아보기 검색 단어 직접 고치기(글쓴이만) ─────────

const MAX_WORDS = 8;
const HANGUL = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;

/** 한국어 단어를 메루카리 검색용 일본어로 바꾼다. 한글이 없으면 일본어로 보고 그대로 돌려준다 */
export async function translateWordForBrag(bragId: number, word: string): Promise<{ ok: true; ja: string; ko: string } | Fail> {
  const viewer = await getViewer();
  if (!viewer?.profile) return { ok: false, message: "회원만 고칠 수 있어요" };
  const w = word.trim().slice(0, 20);
  if (!w) return { ok: false, message: "단어를 적어 주세요" };
  if (!HANGUL.test(w)) return { ok: true, ja: w, ko: "" };
  const supabase = await createClient();
  const { data: brag } = await supabase.from("brags").select("author_id, brag_tags(tags(name, aliases, kind))").eq("id", bragId).maybeSingle();
  if (!brag || brag.author_id !== viewer.id) return { ok: false, message: "고칠 수 있는 글이 아니에요" };
  const works = brag.brag_tags.flatMap((bt) => (bt.tags ? [japaneseName(bt.tags.aliases) ?? bt.tags.name] : []));
  const ja = await translateGoodsWord(w, works);
  if (!ja) return { ok: false, message: "지금은 바꾸지 못했어요. 일본어로 직접 적어 주세요" };
  return { ok: true, ja, ko: w };
}

/** 굿즈 하나(index번째)의 메루카리 검색 단어를 글쓴이가 고친 대로 저장한다 */
export async function saveGoodsWords(bragId: number, index: number, words: { ja: string; ko: string }[]): Promise<{ ok: true } | Fail> {
  const viewer = await getViewer();
  if (!viewer?.profile) return { ok: false, message: "회원만 고칠 수 있어요" };
  if (viewer.profile.banned) return { ok: false, message: "이용이 정지된 계정이에요" };
  const clean = words
    .map((w) => ({ ja: String(w?.ja ?? "").trim().slice(0, 30), ko: String(w?.ko ?? "").trim().slice(0, 20) }))
    .filter((w) => w.ja && !HANGUL.test(w.ja))
    .slice(0, MAX_WORDS);
  if (!clean.length) return { ok: false, message: "단어를 하나 이상 남겨 주세요" };
  const supabase = await createClient();
  const { data: brag } = await supabase.from("brags").select("author_id, items").eq("id", bragId).maybeSingle();
  if (!brag || brag.author_id !== viewer.id) return { ok: false, message: "고칠 수 있는 글이 아니에요" };
  const items = Array.isArray(brag.items) ? (brag.items as Item[]) : [];
  if (!Number.isInteger(index) || index < 0 || index >= items.length) return { ok: false, message: "굿즈를 찾지 못했어요" };
  const next = items.map((it, i) => (i === index ? { ...it, ja: clean.map((w) => w.ja), jaKo: clean.map((w) => w.ko) } : it));
  const patch: { items: Item[]; name_ja?: string } = { items: next };
  if (index === 0) patch.name_ja = clean.map((w) => w.ja).join(" ");
  const { error } = await supabase.from("brags").update(patch).eq("id", bragId).eq("author_id", viewer.id);
  if (error) return { ok: false, message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요" };
  updateTag(CONTENT_TAG);
  refresh();
  return { ok: true };
}
