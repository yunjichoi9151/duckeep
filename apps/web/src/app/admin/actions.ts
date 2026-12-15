"use server";

// 관리자 화면의 저장·삭제. 모든 동작은 먼저 운영자인지 확인하고(DB의 RLS도 한 번 더 막는다),
// 저장한 뒤에는 방문자 화면 캐시(CONTENT_TAG)를 새로 고친다.
import { randomUUID } from "node:crypto";
import { isCoupangApiReady, searchCoupangProducts, toPartnersLink, type CoupangProduct } from "@/lib/coupang";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { coordsFromMapUrl, CURRENCIES, isCoupangPartnersUrl, isCoupangUrl, SCHEDULE_KINDS, thumbPathOf, type TablesInsert, type TablesUpdate, type TagKind } from "@duckeep/shared";
import { requireAdmin } from "@/lib/admin";
import {
  mediaPath,
  oneOf,
  optionalDate,
  optionalInt,
  optionalText,
  optionalUrl,
  text,
  type ActionState,
} from "@/lib/admin-form";
import { downloadImage, fetchLinkPreview, safeFetch } from "@/lib/link-preview";
import { CONTENT_TAG } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

function changed() {
  updateTag(CONTENT_TAG);
  refresh();
}

async function removeMedia(supabase: Supabase, paths: (string | null | undefined)[]) {
  const list = paths.filter((p): p is string => !!p);
  if (list.length) await supabase.storage.from("media").remove(list);
}

function isUniqueViolation(error: { code?: string } | null) {
  return error?.code === "23505";
}

// ───────── 게시물 ─────────

type PostFields = { values: TablesInsert<"posts">; tags: string[] };

/** 게시물이 쓰는 사진 경로 전부(대표 사진, 작은 사진, 카드뉴스와 그 작은 사진) */
function postMedia(p: { cover_path?: string | null; cover_thumb_path?: string | null; card_paths?: string[] }): string[] {
  const list = [p.cover_path, p.cover_thumb_path, ...(p.card_paths ?? []).flatMap((c) => [c, thumbPathOf(c)])];
  if (p.cover_path) list.push(thumbPathOf(p.cover_path));
  return [...new Set(list.filter((x): x is string => !!x))];
}

async function readPostForm(supabase: Supabase, fd: FormData): Promise<{ fields?: PostFields; errors?: Record<string, string> }> {
  const errors: Record<string, string> = {};
  const seriesId = Number(text(fd, "series_id", 20));
  const { data: series } = await supabase.from("series").select("id, number_format").eq("id", seriesId).maybeSingle();
  if (!series) errors.series_id = "시리즈를 골라 주세요";

  const title = text(fd, "title", 200);
  if (!title) errors.title = "제목을 넣어 주세요";
  else if (title.length > 80) errors.title = "제목은 80자까지 쓸 수 있어요";

  const number = optionalInt(fd, "number");
  const slug = optionalText(fd, "slug", 60)?.toLowerCase() ?? null;
  if (series?.number_format) {
    if (number === false || number === null || number < 1) errors.number = "1 이상의 번호를 넣어 주세요";
  } else if (!slug || !/^[a-z0-9][a-z0-9-]{0,59}$/.test(slug)) {
    errors.slug = "영어 소문자·숫자·-로 된 짧은 이름을 넣어 주세요 (예: osaka-popup)";
  }

  const sourceUrl = optionalUrl(fd, "source_url");
  if (sourceUrl === false) errors.source_url = "https://로 시작하는 주소를 넣어 주세요";

  const tags = parseTags(text(fd, "tags", 5000));
  if (Object.keys(errors).length) return { errors };

  return {
    fields: {
      values: {
        series_id: seriesId,
        number: series?.number_format ? (number as number) : null,
        slug: series?.number_format ? null : slug,
        title,
        summary: text(fd, "summary", 500),
        source_url: sourceUrl || null,
        ...coverFields(fd),
        // 공개 상태는 고치기 화면 위쪽 버튼(setPostStatus)으로 바꾼다. 새 게시물은 늘 초안
      },
      tags,
    },
  };
}

/** 카드뉴스 경로들(JSON) */
function parseCardPaths(fd: FormData): string[] {
  try {
    const arr: unknown = JSON.parse(text(fd, "card_paths", 20000) || "[]");
    if (!Array.isArray(arr)) return [];
    const ok = arr.filter((p): p is string => typeof p === "string" && /^posts\/[a-z0-9-]{8,64}\.(jpg|jpeg|png|webp|gif)$/.test(p));
    return [...new Set(ok)].slice(0, 20);
  } catch {
    return [];
  }
}

/** 대표 사진·작은 사진·카드뉴스. 대표 사진을 비우면 카드뉴스 첫 장을 쓴다 */
function coverFields(fd: FormData): Pick<TablesInsert<"posts">, "cover_path" | "cover_thumb_path" | "card_paths"> {
  const cards = parseCardPaths(fd);
  const cover = mediaPath(fd, "cover_path");
  if (!cover) {
    // 카드는 올릴 때 작은 사진도 함께 만든다(thumbs/같은이름.webp)
    return { cover_path: cards[0] ?? null, cover_thumb_path: cards[0] ? thumbPathOf(cards[0]) : null, card_paths: cards };
  }
  const thumb = text(fd, "cover_thumb_path", 200);
  return { cover_path: cover, cover_thumb_path: thumb === thumbPathOf(cover) ? thumb : null, card_paths: cards };
}

function parseTags(raw: string): string[] {
  try {
    const arr = JSON.parse(raw || "[]");
    if (!Array.isArray(arr)) return [];
    const names = arr
      .filter((t): t is string => typeof t === "string")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter((t) => t.length >= 1 && t.length <= 30);
    return [...new Set(names)].slice(0, 20);
  } catch {
    return [];
  }
}

async function saveTags(supabase: Supabase, postId: number, names: string[]) {
  if (names.length) {
    await supabase.from("tags").upsert(
      names.map((name) => ({ name })),
      { onConflict: "name", ignoreDuplicates: true },
    );
  }
  const { data: tags } = names.length ? await supabase.from("tags").select("id").in("name", names) : { data: [] };
  const ids = (tags ?? []).map((t) => t.id);
  await supabase.from("post_tags").delete().eq("post_id", postId);
  if (ids.length) await supabase.from("post_tags").insert(ids.map((tag_id) => ({ post_id: postId, tag_id })));
  await removeUnusedTags(supabase);
}

/**
 * 어느 게시물에도 달리지 않은 '기타' 태그는 지운다. 게시물에서 뺀 태그가 "예전에 쓴 태그"·태그 페이지에 남지 않게.
 * 작품·캐릭터·브랜드로 정리한 태그와 캐릭터가 속한 작품은 게시물이 없어도 남긴다(일정·최애 페이지에서 쓴다).
 */
async function removeUnusedTags(supabase: Supabase) {
  const { data } = await supabase.from("tags").select("id, kind, work_id, post_tags(post_id), schedule_tags(schedule_id)");
  const list = data ?? [];
  const usedAsWork = new Set(list.map((t) => t.work_id).filter((id): id is number => id != null));
  const unused = list
    .filter((t) => t.kind === "other" && !t.post_tags.length && !t.schedule_tags.length && !usedAsWork.has(t.id))
    .map((t) => t.id);
  if (unused.length) await supabase.from("tags").delete().in("id", unused);
}

export async function createPost(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const { fields, errors } = await readPostForm(supabase, fd);
  if (!fields) return { ok: false, errors, message: "입력한 내용을 확인해 주세요" };

  const values = { ...fields.values, status: "draft" as const };

  const { data, error } = await supabase.from("posts").insert(values).select("id").single();
  if (isUniqueViolation(error)) return { ok: false, errors: { number: "이 시리즈에 같은 번호(이름)가 이미 있어요", slug: "이 시리즈에 같은 이름이 이미 있어요" } };
  if (error || !data) return { ok: false, message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요" };

  await saveTags(supabase, data.id, fields.tags);
  updateTag(CONTENT_TAG);
  redirect(`/admin/posts/${data.id}`);
}

export async function updatePost(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const id = Number(text(fd, "id", 20));
  const { data: before } = await supabase.from("posts").select("cover_path, cover_thumb_path, card_paths").eq("id", id).maybeSingle();
  if (!before) return { ok: false, message: "게시물을 찾지 못했어요" };

  const { fields, errors } = await readPostForm(supabase, fd);
  if (!fields) return { ok: false, errors, message: "입력한 내용을 확인해 주세요" };

  const values: TablesUpdate<"posts"> = { ...fields.values };

  const { error } = await supabase.from("posts").update(values).eq("id", id);
  if (isUniqueViolation(error)) return { ok: false, errors: { number: "이 시리즈에 같은 번호(이름)가 이미 있어요", slug: "이 시리즈에 같은 이름이 이미 있어요" } };
  if (error) return { ok: false, message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요" };

  await saveTags(supabase, id, fields.tags);
  // 빠진 사진(대표·카드)과 그 작은 사진을 지운다
  const keep = new Set(postMedia(values));
  await removeMedia(supabase, postMedia(before).filter((p) => !keep.has(p)));
  changed();
  return { ok: true, message: "저장했어요" };
}

/** 게시물 고치기 화면 위쪽의 "공개하기·초안으로·숨기기" 버튼 */
export async function setPostStatus(id: number, status: "draft" | "published" | "hidden"): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  const supabase = await createClient();
  const { data: before } = await supabase.from("posts").select("published_at").eq("id", id).maybeSingle();
  if (!before) return { ok: false, message: "게시물을 찾지 못했어요" };
  const values: TablesUpdate<"posts"> = { status };
  const now = new Date();
  const wasScheduled = !!before.published_at && Date.parse(before.published_at) > now.getTime();
  // 지금 공개: 처음 공개하거나 예약해 둔 것이면 공개 시각을 지금으로
  if (status === "published" && (!before.published_at || wasScheduled)) values.published_at = now.toISOString();
  // 예약을 초안으로 돌리면 예약 시각도 지운다
  if (status === "draft" && wasScheduled) values.published_at = null;
  const { error } = await supabase.from("posts").update(values).eq("id", id);
  if (error) return { ok: false, message: "바꾸지 못했어요. 잠시 후 다시 시도해 주세요" };
  changed();
  return {
    ok: true,
    message:
      status === "published" ? "공개했어요" : status === "hidden" ? "숨겼어요" : wasScheduled ? "예약을 취소했어요" : "초안으로 돌렸어요",
  };
}

/** 예약 공개. when은 서울 시각 "2026-12-12T20:00"(브라우저의 날짜·시간 입력칸 값) */
export async function schedulePost(id: number, when: string): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when)) return { ok: false, message: "날짜와 시간을 골라 주세요" };
  const at = new Date(`${when}:00+09:00`);
  const ms = at.getTime() - Date.now();
  if (!Number.isFinite(ms) || ms < 60_000) return { ok: false, message: "지금보다 1분 이상 뒤로 골라 주세요" };
  if (ms > 90 * 86400_000) return { ok: false, message: "90일 안으로 골라 주세요" };
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("posts")
    .update({ status: "published", published_at: at.toISOString() }, { count: "exact" })
    .eq("id", id);
  if (error || !count) return { ok: false, message: "예약하지 못했어요. 잠시 후 다시 시도해 주세요" };
  changed();
  return { ok: true, message: "예약했어요. 그 시각에 방문자에게 보여요" };
}

export async function deletePost(id: number) {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("posts").select("cover_path, cover_thumb_path, card_paths, items(image_path)").eq("id", id).maybeSingle();
  if (!data) return;
  const { error } = await supabase.from("posts").delete().eq("id", id);
  if (error) throw new Error("삭제하지 못했어요");
  await removeMedia(supabase, [...postMedia(data), ...data.items.map((i) => i.image_path)]);
  await removeUnusedTags(supabase);
  updateTag(CONTENT_TAG);
  redirect("/admin/posts");
}

// ───────── 아이템 ─────────

const ITEM_KINDS = ["product", "link", "info", "place"] as const;

export async function saveItem(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const errors: Record<string, string> = {};

  const postId = Number(text(fd, "post_id", 20));
  const itemId = Number(text(fd, "id", 20)) || null;
  const kind = oneOf(fd, "kind", ITEM_KINDS, "product");

  let placeId: number | null = null;
  let placeName: string | null = null;
  if (kind === "place") {
    placeId = Number(text(fd, "place_id", 20)) || null;
    const { data: place } = placeId ? await supabase.from("places").select("name").eq("id", placeId).maybeSingle() : { data: null };
    if (!place) errors.place_id = "장소를 골라 주세요";
    placeName = place?.name ?? null;
  }

  // 장소 아이템은 이름을 비우면 장소 이름을 쓴다
  const title = text(fd, "title", 200) || placeName || "";
  if (!title) errors.title = "이름을 넣어 주세요";
  else if (title.length > 80) errors.title = "80자까지 쓸 수 있어요";

  const url = kind === "place" ? null : optionalUrl(fd, "url");
  if (url === false) errors.url = "https://로 시작하는 주소를 넣어 주세요";
  if (kind === "link" && !url) errors.url = "링크 주소를 넣어 주세요";

  const price = optionalInt(fd, "price");
  if (price === false) errors.price = "숫자만 넣어 주세요 (예: 12900)";
  const checkedOn = optionalDate(fd, "price_checked_on");
  if (checkedOn === false) errors.price_checked_on = "2026-12-10처럼 넣어 주세요";

  if (Object.keys(errors).length) return { ok: false, errors, message: "입력한 내용을 확인해 주세요" };

  // 쿠팡 일반 주소는 수수료가 안 생긴다. API 키가 있으면 저장할 때 내 파트너스 링크로 바꿔 둔다
  let finalUrl = url || null;
  if (finalUrl && isCoupangUrl(finalUrl) && !isCoupangPartnersUrl(finalUrl) && isCoupangApiReady()) {
    try {
      finalUrl = await toPartnersLink(finalUrl);
    } catch {
      // 바꾸지 못하면 넣은 주소 그대로 저장한다(관리 홈에서 다시 바꿀 수 있다)
    }
  }
  const values: TablesInsert<"items"> = {
    post_id: postId,
    kind,
    title,
    url: finalUrl,
    image_path: mediaPath(fd, "image_path"),
    note: text(fd, "note", 300),
    place_id: placeId,
    disclosure:
      kind === "info" || kind === "place"
        ? "none"
        : // 쿠팡 파트너스 링크는 대가를 받는 링크라 "없음"으로 둘 수 없다(공정위 추천·보증 지침, 쿠팡 파트너스 정책)
          (() => {
            const d = oneOf(fd, "disclosure", ["none", "affiliate", "sponsored"] as const, "none");
            return d === "none" && isCoupangPartnersUrl(finalUrl) ? "affiliate" : d;
          })(),
    status: kind === "product" ? oneOf(fd, "status", ["active", "sold_out", "ended"] as const, "active") : "active",
    price: kind === "product" ? (price as number | null) : null,
    currency: kind === "product" ? oneOf(fd, "currency", CURRENCIES, "KRW") : "KRW",
    // 가격을 넣고 날짜를 비우면 오늘(서울) 날짜로 둔다
    price_checked_on:
      kind === "product" && price != null
        ? ((checkedOn as string | null) ?? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date()))
        : null,
    seller: kind === "info" || kind === "place" ? null : optionalText(fd, "seller", 40),
    body: kind === "info" ? text(fd, "body", 3000) : "",
    copy_texts:
      kind === "info" || kind === "product"
        ? text(fd, "copy_texts", 2000)
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 20)
        : [],
  };

  if (itemId) {
    const { data: before } = await supabase.from("items").select("image_path").eq("id", itemId).eq("post_id", postId).maybeSingle();
    if (!before) return { ok: false, message: "아이템을 찾지 못했어요" };
    const { error } = await supabase.from("items").update(values).eq("id", itemId);
    if (error) return { ok: false, message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요" };
    if (before.image_path && before.image_path !== values.image_path) await removeMedia(supabase, [before.image_path]);
  } else {
    const { data: last } = await supabase
      .from("items")
      .select("sort_order")
      .eq("post_id", postId)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { error } = await supabase.from("items").insert({ ...values, sort_order: (last?.sort_order ?? 0) + 10 });
    if (error) return { ok: false, message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요" };
  }

  changed();
  return { ok: true, message: itemId ? "아이템을 고쳤어요" : "아이템을 추가했어요" };
}

export async function deleteItem(id: number) {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("items").select("image_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("items").delete().eq("id", id);
  if (error) throw new Error("삭제하지 못했어요");
  await removeMedia(supabase, [data?.image_path]);
  changed();
}

/** 아이템 순서를 한 칸 올리거나 내린다 */
export async function moveItem(id: number, direction: "up" | "down") {
  await requireAdmin();
  const supabase = await createClient();
  const { data: item } = await supabase.from("items").select("id, post_id").eq("id", id).maybeSingle();
  if (!item) return;
  const { data: siblings } = await supabase
    .from("items")
    .select("id, sort_order")
    .eq("post_id", item.post_id)
    .order("sort_order")
    .order("id");
  const list = siblings ?? [];
  const index = list.findIndex((s) => s.id === id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= list.length) return;
  [list[index], list[target]] = [list[target], list[index]];
  // 순서를 10, 20, 30…으로 다시 매긴다(같은 값이 섞여 있어도 정리된다)
  await Promise.all(
    list.map((s, i) => supabase.from("items").update({ sort_order: (i + 1) * 10 }).eq("id", s.id)),
  );
  changed();
}

export type LinkPreviewResult =
  | { ok: true; title: string | null; siteName: string | null; imagePath: string | null; imageUrl: string | null }
  | { ok: false; message: string };

/** 링크의 제목·사진을 불러온다. 사진은 Storage에 복사해 둔다(원래 사이트 사진이 바뀌거나 막혀도 보이게) */
/** 다른 사이트의 사진을 받아 media/items에 올린다. 실패하면 null(사진은 직접 넣으면 된다) */
async function saveRemoteImage(url: string): Promise<string | null> {
  try {
    const image = await downloadImage(url);
    if (!image) return null;
    const supabase = await createClient();
    const path = `items/${randomUUID()}.${image.ext}`;
    const { error } = await supabase.storage.from("media").upload(path, image.bytes, { contentType: image.contentType });
    return error ? null : path;
  } catch {
    return null;
  }
}

export async function loadLinkPreview(rawUrl: string): Promise<LinkPreviewResult> {
  await requireAdmin();
  let preview;
  try {
    preview = await fetchLinkPreview(rawUrl);
  } catch (e) {
    return { ok: false, message: e instanceof Error && e.message ? e.message : "페이지를 열지 못했어요" };
  }

  const imagePath = preview.imageUrl ? await saveRemoteImage(preview.imageUrl) : null;

  return {
    ok: true,
    title: preview.title,
    siteName: preview.siteName,
    imagePath,
    imageUrl: imagePath ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${imagePath}` : null,
  };
}

// ───────── 프로필·시리즈 ─────────

export async function saveProfile(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const errors: Record<string, string> = {};

  const name = text(fd, "name", 60);
  if (!name) errors.name = "이름을 넣어 주세요";

  const links: { label: string; url: string }[] = [];
  for (let i = 0; i < 5; i++) {
    const label = text(fd, `link_label_${i}`, 20);
    const url = optionalUrl(fd, `link_url_${i}`);
    if (!label && !url) continue;
    if (!label) errors[`link_label_${i}`] = "버튼 이름을 넣어 주세요";
    if (!url) errors[`link_url_${i}`] = "https://로 시작하는 주소를 넣어 주세요";
    if (label && url) links.push({ label, url });
  }
  if (Object.keys(errors).length) return { ok: false, errors, message: "입력한 내용을 확인해 주세요" };

  const { data: before } = await supabase.from("site_profile").select("avatar_path").eq("id", 1).maybeSingle();
  const avatar = mediaPath(fd, "avatar_path");
  const { error } = await supabase
    .from("site_profile")
    .update({ name, bio: text(fd, "bio", 200), avatar_path: avatar, links, affiliate_notice: text(fd, "affiliate_notice", 300) })
    .eq("id", 1);
  if (error) return { ok: false, message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요" };
  if (before?.avatar_path && before.avatar_path !== avatar) await removeMedia(supabase, [before.avatar_path]);
  changed();
  return { ok: true, message: "프로필을 저장했어요" };
}

export async function saveSeries(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const id = Number(text(fd, "id", 20));
  const errors: Record<string, string> = {};

  const name = text(fd, "name", 60);
  if (!name) errors.name = "이름을 넣어 주세요";
  else if (name.length > 30) errors.name = "30자까지 쓸 수 있어요";
  if (Object.keys(errors).length) return { ok: false, errors };

  const { error } = await supabase
    .from("series")
    .update({ name, is_active: fd.get("is_active") != null })
    .eq("id", id);
  if (error) return { ok: false, message: "저장하지 못했어요" };
  changed();
  return { ok: true, message: `${name} 시리즈를 저장했어요` };
}

// ───────── 장소·저장 목록 ─────────

const PLACE_KINDS = ["popup", "cafe", "shop", "exhibition", "other"] as const;

function optionalCoord(fd: FormData, name: string, limit: number): number | null | false {
  const v = text(fd, name, 30);
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) && Math.abs(n) <= limit ? n : false;
}

export async function savePlace(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const errors: Record<string, string> = {};
  const id = Number(text(fd, "id", 20)) || null;

  const name = text(fd, "name", 100);
  if (!name) errors.name = "장소 이름을 넣어 주세요";
  else if (name.length > 60) errors.name = "60자까지 쓸 수 있어요";

  const naverUrl = optionalUrl(fd, "naver_url");
  if (naverUrl === false) errors.naver_url = "https://로 시작하는 주소를 넣어 주세요";
  const googleUrl = optionalUrl(fd, "google_url");
  if (googleUrl === false) errors.google_url = "https://로 시작하는 주소를 넣어 주세요";

  const lat = optionalCoord(fd, "lat", 90);
  const lng = optionalCoord(fd, "lng", 180);
  if (lat === false) errors.lat = "-90 ~ 90 사이 숫자예요";
  if (lng === false) errors.lng = "-180 ~ 180 사이 숫자예요";
  if ((lat === null) !== (lng === null) && lat !== false && lng !== false) errors.lat = "위도와 경도를 함께 넣어 주세요";

  const country = (text(fd, "country", 2) || "KR").toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) errors.country = "KR, JP처럼 두 글자로 넣어 주세요";

  if (Object.keys(errors).length) return { ok: false, errors, message: "입력한 내용을 확인해 주세요" };

  const listId = Number(text(fd, "map_list_id", 20)) || null;
  const values: TablesInsert<"places"> = {
    name,
    address: text(fd, "address", 200),
    kind: oneOf(fd, "kind", PLACE_KINDS, "other"),
    country,
    naver_url: naverUrl || null,
    google_url: googleUrl || null,
    lat: lat as number | null,
    lng: lng as number | null,
    map_list_id: listId,
    saved_to_list: fd.get("saved_to_list") != null,
  };

  if (id) {
    const { error } = await supabase.from("places").update(values).eq("id", id);
    if (error) return { ok: false, message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요" };
    changed();
    return { ok: true, message: "장소를 저장했어요" };
  }
  const { data, error } = await supabase.from("places").insert(values).select("id").single();
  if (error || !data) return { ok: false, message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요" };
  updateTag(CONTENT_TAG);
  const returnPost = Number(text(fd, "return_post", 12));
  if (Number.isInteger(returnPost) && returnPost > 0) redirect(`/admin/posts/${returnPost}?place=${data.id}`);
  redirect(`/admin/places/${data.id}?saved=1`);
}

export async function deletePlace(id: number): Promise<{ ok: false; message: string } | void> {
  await requireAdmin();
  const supabase = await createClient();
  const { count } = await supabase.from("items").select("id", { count: "exact", head: true }).eq("place_id", id);
  if (count) return { ok: false, message: `게시물 ${count}곳에서 쓰는 장소예요. 그 아이템을 먼저 지워 주세요` };
  const { error } = await supabase.from("places").delete().eq("id", id);
  if (error) return { ok: false, message: "삭제하지 못했어요" };
  updateTag(CONTENT_TAG);
  redirect("/admin/places");
}

/** 지도 공유 링크(구글: maps.app.goo.gl, 네이버: naver.me)를 따라가서 좌표를 찾는다 */
export async function findCoordsFromLink(rawUrl: string): Promise<{ ok: true; lat: number; lng: number } | { ok: false; message: string }> {
  await requireAdmin();
  const isNaver = /naver\.(com|me)/.test(rawUrl);
  const direct = coordsFromMapUrl(rawUrl);
  if (direct) return { ok: true, ...direct };
  try {
    const res = await safeFetch(rawUrl, "text/html", 8000);
    const finalUrl = res.url || rawUrl;
    const fromUrl = coordsFromMapUrl(finalUrl);
    if (fromUrl) return { ok: true, ...fromUrl };

    // 네이버 플레이스 주소(…/place/12345)면 장소 페이지에서 좌표(x=경도, y=위도)를 찾는다
    const placeId = /place\/(\d+)/.exec(finalUrl)?.[1];
    if (isNaver && placeId) {
      const page = await safeFetch(`https://m.place.naver.com/place/${placeId}/home`, "text/html", 8000);
      const html = (await page.text()).slice(0, 1_000_000);
      const m = /"x"\s*:\s*"?(1[0-9]{2}\.\d+)"?\s*,\s*"y"\s*:\s*"?(-?\d{1,2}\.\d+)"?/.exec(html);
      if (m) return { ok: true, lat: Number(m[2]), lng: Number(m[1]) };
    }

    if (!isNaver) {
      const html = (await res.text()).slice(0, 500_000);
      const cleaned = html.replace(/\\u0026/g, "&").replace(/%2C/gi, ",");
      const fromHtml = coordsFromMapUrl(cleaned);
      if (fromHtml) return { ok: true, ...fromHtml };
    }
  } catch {
    // 아래 안내로
  }
  return {
    ok: false,
    message: isNaver
      ? "링크에서 좌표를 찾지 못했어요. 구글맵에서 같은 곳을 찾아 핀을 길게 누르면 나오는 숫자(위도, 경도)를 넣어 주세요"
      : "링크에서 좌표를 찾지 못했어요. 구글맵에서 핀을 길게 누르면 나오는 숫자(위도, 경도)를 넣어 주세요",
  };
}

export async function saveMapList(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const errors: Record<string, string> = {};
  const id = Number(text(fd, "id", 20)) || null;
  const name = text(fd, "name", 60);
  if (!name) errors.name = "목록 이름을 넣어 주세요";
  else if (name.length > 30) errors.name = "30자까지 쓸 수 있어요";
  const googleUrl = optionalUrl(fd, "google_url");
  if (googleUrl === false) errors.google_url = "https://로 시작하는 주소를 넣어 주세요";
  const naverUrl = optionalUrl(fd, "naver_url");
  if (naverUrl === false) errors.naver_url = "https://로 시작하는 주소를 넣어 주세요";
  const sortOrder = optionalInt(fd, "sort_order");
  if (Object.keys(errors).length) return { ok: false, errors };

  const values = { name, google_url: googleUrl || null, naver_url: naverUrl || null, sort_order: typeof sortOrder === "number" ? sortOrder : 0 };
  const { error } = id
    ? await supabase.from("map_lists").update(values).eq("id", id)
    : await supabase.from("map_lists").insert(values);
  if (error) return { ok: false, message: "저장하지 못했어요" };
  changed();
  return { ok: true, message: `${name} 목록을 저장했어요` };
}

export async function deleteMapList(id: number) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("map_lists").delete().eq("id", id);
  if (error) throw new Error("삭제하지 못했어요");
  changed();
}

// ───────── 일정 ─────────

export type ScheduleActionState = (NonNullable<ActionState> & { duplicates?: { id: number; title: string; period: string }[] }) | null;

/** 일정 저장. 같은 날짜에 같은 장소나 같은 최애 일정이 있으면 먼저 알려 주고, "그래도 저장"을 고르면 저장한다 */
export async function saveSchedule(_prev: ScheduleActionState, fd: FormData): Promise<ScheduleActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const errors: Record<string, string> = {};
  const id = Number(text(fd, "id", 20)) || null;

  const kind = oneOf(fd, "kind", SCHEDULE_KINDS, "other");
  const title = text(fd, "title", 200);
  if (!title) errors.title = "일정 이름을 넣어 주세요";
  else if (title.length > 100) errors.title = "100자까지 쓸 수 있어요";
  const startsOn = optionalDate(fd, "starts_on");
  const endsOn = optionalDate(fd, "ends_on");
  if (!startsOn) errors.starts_on = "시작일을 골라 주세요";
  if (endsOn === false) errors.ends_on = "날짜를 다시 골라 주세요";
  if (startsOn && endsOn && endsOn < startsOn) errors.ends_on = "시작일보다 뒤여야 해요";
  const startsAt = text(fd, "starts_at", 5);
  if (startsAt && !/^\d{2}:\d{2}$/.test(startsAt)) errors.starts_at = "시각을 다시 골라 주세요";
  const sourceUrl = optionalUrl(fd, "source_url");
  if (sourceUrl === false) errors.source_url = "https://로 시작하는 주소를 넣어 주세요";
  const buyUrl = optionalUrl(fd, "buy_url");
  if (buyUrl === false) errors.buy_url = "https://로 시작하는 주소를 넣어 주세요";
  const note = text(fd, "note", 400);
  if (note.length > 300) errors.note = "300자까지 쓸 수 있어요";
  const tags = parseTags(text(fd, "tags", 2000));
  if (Object.keys(errors).length) return { ok: false, errors, message: "입력한 내용을 확인해 주세요" };

  const placeId = Number(text(fd, "place_id", 20)) || null;
  const postId = Number(text(fd, "post_id", 20)) || null;
  const visible = text(fd, "status", 20) !== "hidden";
  const last = (endsOn as string | null) ?? (startsOn as string);

  // 중복 확인: 기간이 겹치고, 같은 장소이거나 같은 최애 태그가 붙은 일정
  if (fd.get("confirm_duplicate") == null) {
    const { data: near } = await supabase
      .from("schedules")
      .select("id, title, starts_on, ends_on, place_id, schedule_tags(tags(name))")
      .lte("starts_on", last)
      .or(`ends_on.gte.${startsOn},and(ends_on.is.null,starts_on.gte.${startsOn})`)
      .limit(50);
    const dup = (near ?? []).filter(
      (n) =>
        n.id !== id &&
        ((placeId && n.place_id === placeId) || n.schedule_tags.some((st) => st.tags && tags.includes(st.tags.name))),
    );
    if (dup.length) {
      return {
        ok: false,
        message: "같은 기간에 비슷한 일정이 이미 있어요. 다른 일정이 맞으면 ‘그래도 저장’을 고르고 다시 저장해 주세요",
        duplicates: dup.map((d) => ({ id: d.id, title: d.title, period: d.ends_on ? `${d.starts_on} ~ ${d.ends_on}` : d.starts_on })),
      };
    }
  }

  const values = {
    kind,
    title,
    starts_on: startsOn as string,
    ends_on: (endsOn as string | null) || null,
    starts_at: startsAt || null,
    place_id: placeId,
    post_id: postId,
    source_url: sourceUrl || null,
    buy_url: buyUrl || null,
    note,
    status: visible ? ("published" as const) : ("hidden" as const),
    published_at: visible ? new Date().toISOString() : null,
  };
  let scheduleId = id;
  if (id) {
    // 이미 공개한 일정은 공개 시각을 그대로 둔다
    const { data: before } = await supabase.from("schedules").select("status, published_at").eq("id", id).maybeSingle();
    if (before?.status === "published" && visible) values.published_at = before.published_at;
    const { error } = await supabase.from("schedules").update(values).eq("id", id);
    if (error) return { ok: false, message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요" };
  } else {
    const { data, error } = await supabase.from("schedules").insert(values).select("id").single();
    if (error || !data) return { ok: false, message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요" };
    scheduleId = data.id;
  }
  await saveScheduleTags(supabase, scheduleId!, tags);
  changed();
  if (!id) redirect(`/admin/schedules/${scheduleId}?saved=1`);
  return { ok: true, message: "일정을 저장했어요" };
}

async function saveScheduleTags(supabase: Supabase, scheduleId: number, names: string[]) {
  if (names.length) {
    await supabase.from("tags").upsert(
      names.map((name) => ({ name })),
      { onConflict: "name", ignoreDuplicates: true },
    );
  }
  const { data: tags } = names.length ? await supabase.from("tags").select("id").in("name", names) : { data: [] };
  await supabase.from("schedule_tags").delete().eq("schedule_id", scheduleId);
  const ids = (tags ?? []).map((t) => t.id);
  if (ids.length) await supabase.from("schedule_tags").insert(ids.map((tag_id) => ({ schedule_id: scheduleId, tag_id })));
  await removeUnusedTags(supabase);
}

export async function deleteSchedule(id: number) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("schedules").delete().eq("id", id);
  if (error) throw new Error("삭제하지 못했어요");
  await removeUnusedTags(supabase);
  changed();
  redirect("/admin/schedules");
}

// ───────── 태그 ─────────

const TAG_KINDS: TagKind[] = ["work", "character", "brand", "other"];

/** "토끼, うさぎ" → ["토끼", "うさぎ"]. 태그 이름과 같은 것, 겹치는 것은 뺀다 */
function parseAliases(raw: string, name: string): string[] {
  const list = raw
    .split(/[,\n]/)
    .map((a) => a.trim().replace(/^#/, ""))
    .filter((a) => a && a.length <= 30 && a !== name);
  return [...new Set(list)].slice(0, 10);
}

/** 태그 이름·종류·작품·다른 표기 저장. id가 없으면 새로 만든다 */
export async function saveTag(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const errors: Record<string, string> = {};
  const id = Number(text(fd, "id", 20)) || null;
  const name = text(fd, "name", 60).replace(/^#/, "").trim();
  if (!name) errors.name = "태그 이름을 넣어 주세요";
  else if (name.length > 30) errors.name = "30자까지 쓸 수 있어요";
  const kind = text(fd, "kind", 20) as TagKind;
  if (!TAG_KINDS.includes(kind)) errors.kind = "종류를 골라 주세요";
  let workId = Number(text(fd, "work_id", 20)) || null;
  if (kind !== "character") workId = null;
  if (workId) {
    const { data: work } = await supabase.from("tags").select("id, kind").eq("id", workId).maybeSingle();
    if (!work || work.kind !== "work" || work.id === id) errors.work_id = "작품으로 정리한 태그만 고를 수 있어요";
  }
  if (Object.keys(errors).length) return { ok: false, errors };

  const values = { name, kind, work_id: workId, aliases: parseAliases(text(fd, "aliases", 400), name) };
  const { error } = id ? await supabase.from("tags").update(values).eq("id", id) : await supabase.from("tags").insert(values);
  if (isUniqueViolation(error)) return { ok: false, errors: { name: "같은 이름의 태그가 이미 있어요. 그 태그로 합치기를 써 주세요" } };
  if (error) return { ok: false, message: "저장하지 못했어요" };
  // 작품이 아니게 바뀌면, 이 작품에 묶여 있던 캐릭터의 연결을 푼다
  if (id && kind !== "work") await supabase.from("tags").update({ work_id: null }).eq("work_id", id);
  changed();
  return { ok: true, message: `#${name} 태그를 저장했어요` };
}

/** 표기만 다른 같은 태그를 하나로. from의 게시물·캐릭터 연결을 into로 옮기고, from 이름은 into의 다른 표기로 남긴다 */
export async function mergeTag(fromId: number, intoId: number) {
  await requireAdmin();
  if (!fromId || !intoId || fromId === intoId) throw new Error("합칠 태그를 골라 주세요");
  const supabase = await createClient();
  const { data: tags } = await supabase.from("tags").select("id, name, aliases").in("id", [fromId, intoId]);
  const from = tags?.find((t) => t.id === fromId);
  const into = tags?.find((t) => t.id === intoId);
  if (!from || !into) throw new Error("태그를 찾지 못했어요");

  const { data: links } = await supabase.from("post_tags").select("post_id").eq("tag_id", fromId);
  const postIds = (links ?? []).map((l) => l.post_id);
  if (postIds.length) {
    const { error } = await supabase
      .from("post_tags")
      .upsert(postIds.map((post_id) => ({ post_id, tag_id: intoId })), { onConflict: "post_id,tag_id", ignoreDuplicates: true });
    if (error) throw new Error("합치지 못했어요");
  }
  await supabase.from("tags").update({ work_id: intoId }).eq("work_id", fromId);
  const aliases = [...new Set([...into.aliases, from.name, ...from.aliases])].filter((a) => a !== into.name).slice(0, 20);
  await supabase.from("tags").update({ aliases }).eq("id", intoId);
  const { error } = await supabase.from("tags").delete().eq("id", fromId);
  if (error) throw new Error("합치지 못했어요");
  changed();
}

/** 태그 삭제. 게시물에서도 떨어진다 */
export async function deleteTag(id: number) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("tags").delete().eq("id", id);
  if (error) throw new Error("삭제하지 못했어요");
  changed();
}

// ───────── 문의 ─────────

export async function setInquiryStatus(id: number, status: "new" | "done") {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("inquiries").update({ status }).eq("id", id);
  if (error) throw new Error("바꾸지 못했어요");
  refresh();
}

export async function deleteInquiry(id: number) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("inquiries").delete().eq("id", id);
  if (error) throw new Error("삭제하지 못했어요");
  refresh();
}

/** 국내 주소 → 좌표(네이버 Geocoding). 네이버 지도 키와 시크릿이 있어야 쓸 수 있다 */
export async function findCoordsFromAddress(
  address: string,
): Promise<{ ok: true; lat: number; lng: number; roadAddress: string | null } | { ok: false; message: string }> {
  await requireAdmin();
  const keyId = process.env.NEXT_PUBLIC_NAVER_MAP_KEY_ID;
  const key = process.env.NAVER_MAP_KEY;
  if (!keyId || !key) return { ok: false, message: "네이버 지도 키가 없어서 주소로 찾을 수 없어요(docs/setup.md 참고)" };
  const q = address.trim().slice(0, 200);
  if (!q) return { ok: false, message: "주소를 먼저 넣어 주세요" };
  try {
    const res = await fetch(`https://maps.apigw.ntruss.com/map-geocode/v2/geocode?query=${encodeURIComponent(q)}`, {
      headers: { "x-ncp-apigw-api-key-id": keyId, "x-ncp-apigw-api-key": key, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { ok: false, message: `네이버에서 주소를 찾지 못했어요 (${res.status})` };
    const data = (await res.json()) as { addresses?: { x: string; y: string; roadAddress?: string }[] };
    const first = data.addresses?.[0];
    if (!first) return { ok: false, message: "이 주소로는 좌표를 찾지 못했어요. 도로명 주소(층·호수 빼고)로 다시 넣어 보세요" };
    return { ok: true, lat: Number(first.y), lng: Number(first.x), roadAddress: first.roadAddress || null };
  } catch {
    return { ok: false, message: "네이버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요" };
  }
}

// ───────── 아이템 재사용 ─────────

export type ReusableItem = { id: number; title: string; kind: string; postTitle: string; seller: string | null; price: number | null; currency: string };

/** 다른 게시물에 넣었던 아이템 찾기(이름·판매처로) */
export async function searchReusableItems(postId: number, query: string): Promise<ReusableItem[]> {
  await requireAdmin();
  const supabase = await createClient();
  const q = query.trim().slice(0, 50).replace(/[\\%_]/g, (c) => `\\${c}`);
  let req = supabase
    .from("items")
    .select("id, title, kind, seller, price, currency, posts(title)")
    .neq("post_id", postId)
    .order("created_at", { ascending: false })
    .limit(20);
  if (q) req = req.or(`title.ilike.%${q.replace(/[,()]/g, " ")}%,seller.ilike.%${q.replace(/[,()]/g, " ")}%`);
  const { data } = await req;
  return (data ?? []).map((i) => ({
    id: i.id,
    title: i.title,
    kind: i.kind,
    seller: i.seller,
    price: i.price,
    currency: i.currency,
    postTitle: i.posts?.title ?? "",
  }));
}

/** 예전 아이템을 이 게시물 맨 아래에 복사해 넣는다. 사진은 따로 복사해서 한쪽을 지워도 다른 쪽이 안 깨지게 한다 */
export async function copyItemToPost(itemId: number, postId: number): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  const supabase = await createClient();
  const { data: src } = await supabase.from("items").select("*").eq("id", itemId).maybeSingle();
  if (!src) return { ok: false, message: "아이템을 찾지 못했어요" };

  let imagePath: string | null = null;
  if (src.image_path) {
    const ext = src.image_path.split(".").pop() ?? "jpg";
    const next = `items/${randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("media").copy(src.image_path, next);
    imagePath = error ? null : next;
  }
  const { data: last } = await supabase
    .from("items")
    .select("sort_order")
    .eq("post_id", postId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase.from("items").insert({
    post_id: postId,
    kind: src.kind,
    title: src.title,
    url: src.url,
    image_path: imagePath,
    note: src.note,
    disclosure: src.disclosure,
    status: src.status,
    price: src.price,
    currency: src.currency,
    price_checked_on: src.price_checked_on,
    seller: src.seller,
    place_id: src.place_id,
    body: src.body,
    copy_texts: src.copy_texts,
    sort_order: (last?.sort_order ?? 0) + 10,
  });
  if (error) return { ok: false, message: "가져오지 못했어요" };
  changed();
  return { ok: true, message: `‘${src.title}’을 가져왔어요. 가격·날짜가 지금도 맞는지 확인해 주세요` };
}

// ───────── 링크 점검 ─────────

export type LinkCheck = {
  itemId: number;
  postId: number;
  postTitle: string;
  title: string;
  url: string;
  result: "ok" | "broken" | "unknown";
  detail: string;
};

/** 공개 게시물 아이템 링크가 아직 열리는지 확인한다. 쇼핑몰은 자동 접속을 막기도 해서 그런 곳은 "직접 확인"으로 둔다 */
export async function checkLinks(): Promise<LinkCheck[]> {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase
    .from("items")
    .select("id, title, url, post_id, posts!inner(title, status)")
    .not("url", "is", null)
    .eq("posts.status", "published")
    .limit(100);
  const items = (data ?? []).filter((i): i is typeof i & { url: string } => !!i.url);

  const check = async (i: (typeof items)[number]): Promise<LinkCheck> => {
    const base = { itemId: i.id, postId: i.post_id, postTitle: i.posts.title, title: i.title, url: i.url };
    // 쿠팡은 자동 접속을 늘 막아서(봇 차단) 열어 볼 수 없다. 접속하지 않고 바로 "직접 확인"
    if (isCoupangUrl(i.url)) return { ...base, result: "unknown", detail: "쿠팡은 자동 확인을 막아 두었어요. 직접 열어 확인해 주세요" };
    try {
      const res = await safeFetch(i.url, "text/html,*/*;q=0.5", 7000);
      void res.body?.cancel();
      if (res.ok) return { ...base, result: "ok", detail: "열려요" };
      if (res.status === 404 || res.status === 410) return { ...base, result: "broken", detail: `페이지가 없어요 (${res.status})` };
      if (res.status >= 500) return { ...base, result: "broken", detail: `사이트 오류 (${res.status})` };
      return { ...base, result: "unknown", detail: `이 사이트는 자동 확인을 막아 두었어요 (${res.status}). 직접 열어 확인해 주세요` };
    } catch {
      return { ...base, result: "unknown", detail: "응답이 없어요. 직접 열어 확인해 주세요" };
    }
  };

  // 한 번에 5개씩
  const results: LinkCheck[] = [];
  for (let i = 0; i < items.length; i += 5) {
    results.push(...(await Promise.all(items.slice(i, i + 5).map(check))));
  }
  // 결과를 아이템에 남겨 둔다(관리 홈의 "할 일"에 끊긴 링크 수가 보인다)
  const checkedAt = new Date().toISOString();
  for (const state of ["ok", "broken", "unknown"] as const) {
    const ids = results.filter((r) => r.result === state).map((r) => r.itemId);
    if (ids.length) await supabase.from("items").update({ link_status: state, link_checked_at: checkedAt }).in("id", ids);
  }
  refresh();

  const order = { broken: 0, unknown: 1, ok: 2 };
  return results.sort((a, b) => order[a.result] - order[b.result]);
}

// ───────── 사진 정리 ─────────

const MEDIA_FOLDERS = ["posts", "thumbs", "items", "profile"] as const;

/**
 * 어디에도 쓰이지 않는 사진을 지운다(올렸다가 저장하지 않고 나간 사진, 지운 데이터의 남은 사진 등).
 * 막 올리는 중인 사진을 지우지 않도록 1시간이 지난 것만 지운다.
 */
export async function cleanUnusedMedia(): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  const supabase = await createClient();

  const [posts, items, profile] = await Promise.all([
    supabase.from("posts").select("cover_path, cover_thumb_path, card_paths"),
    supabase.from("items").select("image_path"),
    supabase.from("site_profile").select("avatar_path"),
  ]);
  if (posts.error || items.error || profile.error) return { ok: false, message: "확인하지 못했어요. 잠시 후 다시 시도해 주세요" };

  const used = new Set<string>([
    ...(posts.data ?? []).flatMap((p) => postMedia(p)),
    ...(items.data ?? []).flatMap((i) => (i.image_path ? [i.image_path] : [])),
    ...(profile.data ?? []).flatMap((p) => (p.avatar_path ? [p.avatar_path] : [])),
  ]);

  const cutoff = Date.now() - 60 * 60 * 1000;
  const unused: string[] = [];
  let recent = 0;
  let firstReady = Infinity;
  for (const folder of MEDIA_FOLDERS) {
    const { data, error } = await supabase.storage.from("media").list(folder, { limit: 1000 });
    if (error) return { ok: false, message: "사진 목록을 읽지 못했어요" };
    for (const f of data ?? []) {
      const path = `${folder}/${f.name}`;
      if (!f.id || used.has(path)) continue;
      const created = Date.parse(f.created_at ?? "");
      if (created < cutoff) unused.push(path);
      else {
        recent++;
        firstReady = Math.min(firstReady, created + 60 * 60 * 1000);
      }
    }
  }
  // 1시간이 안 된 사진은 남겨 두고, 언제 정리할 수 있는지 알려 준다
  const waitNote = recent
    ? ` 올린 지 1시간이 안 된 사진 ${recent}개는 남겨 뒀어요(${Math.max(1, Math.ceil((firstReady - Date.now()) / 60000))}분 뒤부터 정리할 수 있어요).`
    : "";
  if (!unused.length) return { ok: true, message: `지울 사진이 없어요.${waitNote}` };
  for (let i = 0; i < unused.length; i += 100) {
    const { error } = await supabase.storage.from("media").remove(unused.slice(i, i + 100));
    if (error) return { ok: false, message: "일부 사진을 지우지 못했어요. 다시 시도해 주세요" };
  }
  return { ok: true, message: `쓰지 않는 사진 ${unused.length}개를 지웠어요.${waitNote}` };
}

// ───────── 쿠팡 파트너스 ─────────

type CoupangResult<T> = { ok: true; data: T } | { ok: false; message: string };
const coupangError = (e: unknown) => ({ ok: false as const, message: e instanceof Error ? e.message : "쿠팡 API에 연결하지 못했어요" });

/** 일반 쿠팡 주소 → 내 파트너스 링크(API 키가 있을 때) */
export async function convertCoupangLink(url: string): Promise<CoupangResult<string>> {
  await requireAdmin();
  if (!isCoupangUrl(url)) return { ok: false, message: "쿠팡 상품 주소가 아니에요" };
  if (isCoupangPartnersUrl(url)) return { ok: true, data: url };
  try {
    return { ok: true, data: await toPartnersLink(url) };
  } catch (e) {
    return coupangError(e);
  }
}

/** 이미 넣어 둔 일반 쿠팡 주소를 한꺼번에 파트너스 링크로 바꾼다(API 키가 있을 때).
 *  쿠팡 호출 한도 때문에 한 번에 10개까지만 바꾸고, 남은 건 다시 누르면 이어서 바꾼다 */
export async function convertPlainCoupangLinks(): Promise<CoupangResult<{ converted: number; left: number }>> {
  await requireAdmin();
  if (!isCoupangApiReady()) return { ok: false, message: "쿠팡 파트너스 API 키가 아직 없어요" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("items").select("id, url").or("url.ilike.%coupang.com%,url.ilike.%coupa.ng%").limit(500);
  if (error) return { ok: false, message: "아이템을 불러오지 못했어요" };
  const plain = (data ?? []).filter((i) => isCoupangUrl(i.url) && !isCoupangPartnersUrl(i.url));
  let converted = 0;
  for (const item of plain.slice(0, 10)) {
    try {
      const link = await toPartnersLink(item.url!);
      const { error: upErr } = await supabase.from("items").update({ url: link, disclosure: "affiliate" }).eq("id", item.id);
      if (!upErr) converted++;
    } catch (e) {
      if (!converted) return coupangError(e);
      break;
    }
  }
  if (converted) updateTag(CONTENT_TAG);
  refresh();
  return { ok: true, data: { converted, left: plain.length - converted } };
}

/** 쿠팡에서 상품 찾기(API 키가 있을 때). 키워드는 2~50자 */
export async function searchCoupang(keyword: string): Promise<CoupangResult<CoupangProduct[]>> {
  await requireAdmin();
  const q = keyword.trim().slice(0, 50);
  if (q.length < 2) return { ok: false, message: "두 글자 이상 넣어 주세요" };
  try {
    return { ok: true, data: await searchCoupangProducts(q) };
  } catch (e) {
    return coupangError(e);
  }
}

/** 고른 쿠팡 상품의 사진을 우리 저장소로 가져온다(쿠팡 사진 주소는 바뀔 수 있어서) */
export async function importCoupangImage(imageUrl: string): Promise<{ imagePath: string | null }> {
  await requireAdmin();
  let host = "";
  try {
    host = new URL(imageUrl).hostname;
  } catch {
    return { imagePath: null };
  }
  if (!/(^|\.)coupangcdn\.com$/.test(host)) return { imagePath: null };
  return { imagePath: await saveRemoteImage(imageUrl) };
}
