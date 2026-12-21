"use server";

// 회원이 일정을 올리고·고치고·지우고, 일정을 신고한다.
// 로그인한 회원의 권한으로 저장하고, DB가 한 번 더 막는다(자기 일정만, 하루 10개, 신고로 가려진 일정은 다시 공개 불가).
import { extractMapLink } from "@/lib/map-link";
import { refresh, revalidatePath, updateTag } from "next/cache";
import { notifyOperators } from "@/lib/operator-notify";
import { redirect } from "next/navigation";
import { isUndated, linkProblem, SAVABLE_SCHEDULE_KINDS, toSeoulDate } from "@duckeep/shared";
import { oneOf, optionalUrl, scheduleDates, text, type ActionState } from "@/lib/admin-form";
import { getViewer } from "@/lib/member";
import { isOperatorMember } from "@/lib/operator";
import { isScheduleReporter, saveRevision, setScheduleReporter } from "@/lib/schedule-reporter";
import { normalizeThreadsHandle } from "@/lib/threads";
import { REPORT_REASONS, type ReportReason } from "@/lib/report-reasons";
import { CONTENT_TAG } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@duckeep/shared";
import { lookupNaverPlace } from "@/lib/naver-place";
import { isGoogleMapsUrl, lookupGooglePlace } from "@/lib/google-place";
import { geocodeAddress, looksLikeAddress } from "@/lib/address-geocode";
import { parsePerks } from "@/lib/perks";
import { AiUnavailable, pauseAi } from "@/lib/ai-status";
import { posterReadEnabled, readPoster, type PosterGuess } from "@/lib/poster-read";

export type MemberScheduleState = (NonNullable<ActionState> & { duplicates?: { id: number; title: string; period: string }[] }) | null;

async function activeMember() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/schedule/new");
  if (!viewer.profile) redirect("/welcome?next=/schedule/new");
  return viewer;
}

function changed() {
  updateTag(CONTENT_TAG);
  refresh();
}

/**
 * 일정 올리기의 "새 장소 추가": 네이버지도·구글맵 링크로 이름·주소를 불러와 보여 준다(저장은 일정을 저장할 때).
 * 링크 대신 주소를 넣으면 주소로 위치를 찾고(byAddress), 이름은 회원이 적는다.
 */
export async function previewNaverPlace(
  raw: string,
): Promise<{ ok: true; name: string; address: string; byAddress?: boolean } | { ok: false; message: string }> {
  // 공유로 복사한 글이 통째로 와도 링크만 쓴다
  const url = extractMapLink(raw).trim();
  const viewer = await activeMember();
  if (viewer.profile?.banned) return { ok: false, message: "이용이 정지된 계정이에요" };
  if (looksLikeAddress(url)) {
    const hit = await geocodeAddress(url);
    if (!hit) return { ok: false, message: "이 주소로 위치를 찾지 못했어요. 도로명 주소로 다시 적거나 지도 링크를 붙여 넣어 주세요" };
    return { ok: true, name: "", address: hit.address, byAddress: true };
  }
  if (isGoogleMapsUrl(url)) {
    const g = await lookupGooglePlace(url);
    if (!g) return { ok: false, message: "장소를 불러오지 못했어요. 구글맵에서 장소를 연 뒤 ‘공유 → 링크 복사’ 주소인지 확인해 주세요" };
    return { ok: true, name: g.name, address: g.address };
  }
  const place = await lookupNaverPlace(url);
  if (!place) return { ok: false, message: "장소를 불러오지 못했어요. 네이버지도·구글맵의 ‘공유 → 링크 복사’ 주소인지 확인해 주세요" };
  return { ok: true, name: place.name, address: place.address };
}

/** 주소로 찾은 장소를 넣고 그 id를 돌려준다. 같은 이름·같은 주소가 이미 있으면 그걸 쓴다 */
async function placeFromAddress(address: string, name: string, userId: string): Promise<number | null> {
  const hit = await geocodeAddress(address);
  if (!hit) return null;
  const admin = createAdminClient();
  const { data: same } = await admin.from("places").select("id").eq("name", name).eq("address", hit.address).limit(1).maybeSingle();
  if (same) return same.id;
  const { data, error } = await admin
    .from("places")
    .insert({ name, address: hit.address, lat: hit.lat, lng: hit.lng, country: hit.country, created_by: userId })
    .select("id")
    .single();
  return error || !data ? null : data.id;
}

/** 지도 링크(네이버지도·구글맵)의 장소를 찾거나 새로 넣고 그 id를 돌려준다. 같은 장소·같은 이름이 이미 있으면 그걸 쓴다 */
async function placeFromNaverLink(url: string, userId: string): Promise<number | null> {
  const admin = createAdminClient();
  if (isGoogleMapsUrl(url)) {
    const g = await lookupGooglePlace(url);
    if (!g) return null;
    const { data: same } = await admin
      .from("places")
      .select("id")
      .or(`google_url.eq.${JSON.stringify(g.googleUrl)},name.eq.${JSON.stringify(g.name)}`)
      .limit(1)
      .maybeSingle();
    if (same) return same.id;
    const { data, error } = await admin
      .from("places")
      .insert({ name: g.name, address: g.address, lat: g.lat, lng: g.lng, country: g.country, google_url: g.googleUrl, created_by: userId })
      .select("id")
      .single();
    return error || !data ? null : data.id;
  }
  const place = await lookupNaverPlace(url);
  if (!place) return null;
  const { data: same } = await admin
    .from("places")
    .select("id")
    .or(`naver_url.ilike.%place/${place.placeId}%,name.eq.${JSON.stringify(place.name)}`)
    .limit(1)
    .maybeSingle();
  if (same) return same.id;
  const { data, error } = await admin
    .from("places")
    .insert({ name: place.name, address: place.address, lat: place.lat, lng: place.lng, country: "KR", naver_url: place.naverUrl, created_by: userId })
    .select("id")
    .single();
  return error || !data ? null : data.id;
}

export async function saveMemberSchedule(_prev: MemberScheduleState, fd: FormData): Promise<MemberScheduleState> {
  const viewer = await activeMember();
  if (viewer.profile?.banned) return { ok: false, message: "이용이 정지된 계정이라 일정을 올릴 수 없어요" };
  const supabase = await createClient();
  const errors: Record<string, string> = {};
  const id = Number(text(fd, "id", 20)) || null;

  const kind = oneOf(fd, "kind", SAVABLE_SCHEDULE_KINDS, "other");
  const title = text(fd, "title", 200);
  if (!title) errors.title = "일정 이름을 넣어 주세요";
  else if (title.length > 100) errors.title = "100자까지 쓸 수 있어요";
  // 날짜(판매에서 "날짜 미정"을 고르면 그달 1일, 마감일·시각 없음)
  const { startsOn, endsOn, startsAt, monthOnly } = scheduleDates(fd, kind, errors);
  // 제보자 스레드 아이디: 운영자 계정만 적는다(DB도 운영자 계정이 아니면 막는다)
  const operator = await isOperatorMember(viewer.id);
  // "발매 시기 미정"은 운영자 계정만 새로 고를 수 있다(원래 시기 미정이던 일정을 고칠 때는 그대로 둘 수 있다)
  if (startsOn && isUndated(startsOn, monthOnly) && !operator) {
    const { data: before } = id ? await supabase.from("schedules").select("starts_on, month_only").eq("id", id).maybeSingle() : { data: null };
    if (!before || !isUndated(before.starts_on, before.month_only)) errors.month = "몇 년인지 골라 주세요";
  }
  const reporterRaw = operator ? text(fd, "reporter_handle", 200) : "";
  const reporterHandle = reporterRaw ? normalizeThreadsHandle(reporterRaw) : null;
  if (reporterRaw && !reporterHandle) errors.reporter_handle = "스레드 아이디나 프로필 주소를 넣어 주세요";
  // 출처 링크는 선택: 공식 공지가 아니어도(SNS·커뮤니티 글) 된다. 확인은 신고로 한다
  const sourceUrl = optionalUrl(fd, "source_url");
  if (sourceUrl === false) errors.source_url = "주소를 확인해 주세요 (예: www.○○.com/…)";
  // 구매처(신상품 판매 페이지 등)는 넣을 수 있다. 제휴(수수료) 링크·단축 주소는 받지 않는다(lib: linkProblem)
  const buyUrl = optionalUrl(fd, "buy_url");
  if (buyUrl === false) errors.buy_url = "주소를 확인해 주세요 (예: www.○○.com/…)";
  else if (buyUrl && linkProblem(buyUrl)) errors.buy_url = linkProblem(buyUrl)!;
  let placeId = Number(text(fd, "place_id", 20)) || null;
  // 목록에 없는 장소: 네이버지도 링크로 새로 더한다
  const newPlaceUrl = extractMapLink(text(fd, "new_place_url", 500));
  if (!placeId && newPlaceUrl) {
    placeId = await placeFromNaverLink(newPlaceUrl, viewer.id);
    if (!placeId) errors.place_id = "장소를 불러오지 못했어요. 지도 링크를 다시 확인하거나 이름만 적어 주세요";
  }
  // 목록에 없는 장소: 주소로 새로 더한다(이름은 회원이 적는다)
  const newPlaceAddress = text(fd, "new_place_address", 200);
  if (!placeId && !newPlaceUrl && newPlaceAddress) {
    const newPlaceName = text(fd, "new_place_name", 80);
    if (!newPlaceName) errors.place_id = "장소 이름을 적어 주세요";
    else if (newPlaceName.length > 60) errors.place_id = "장소 이름은 60자까지 쓸 수 있어요";
    else {
      placeId = await placeFromAddress(newPlaceAddress, newPlaceName, viewer.id);
      if (!placeId) errors.place_id = "주소로 장소를 넣지 못했어요. 지도 링크를 붙여 넣거나 이름만 적어 주세요";
    }
  }
  const placeText = text(fd, "place_text", 200);
  if (placeText.length > 100) errors.place_text = "100자까지 쓸 수 있어요";
  // 판매에서 매장을 골랐으면 장소(목록·지도 링크·이름 중 하나)가 있어야 한다. 비우면 온라인으로 저장돼 버린다
  if (text(fd, "sale_where", 10) === "store" && !placeId && !placeText && !errors.place_id)
    errors.place_text = "파는 매장을 정해 주세요. 해외 매장처럼 목록에 없으면 위의 ‘이름만 적기’로 적어도 돼요";
  const placeUrl = optionalUrl(fd, "place_url");
  if (placeUrl === false) errors.place_url = "https://로 시작하는 지도 주소를 넣어 주세요";
  const imageCredit = text(fd, "image_credit", 200);
  if (imageCredit.length > 100) errors.image_credit = "100자까지 쓸 수 있어요";
  const note = text(fd, "note", 400);
  if (note.length > 300) errors.note = "300자까지 쓸 수 있어요";
  const perkNote = text(fd, "perk_note", 400);
  if (perkNote.length > 200) errors.perk_note = "200자까지 쓸 수 있어요";
  const perks = parsePerks(text(fd, "perks", 5000));
  let tagNames: string[] = [];
  try {
    const raw: unknown = JSON.parse(text(fd, "tags", 2000) || "[]");
    tagNames = Array.isArray(raw) ? raw.filter((t): t is string => typeof t === "string").slice(0, 10) : [];
  } catch {
    tagNames = [];
  }
  if (!tagNames.length) errors.tags = "작품을 하나 이상 골라 주세요";
  // 사진: 브라우저가 media 버킷의 members/회원 id/ 에 올린 경로만 받는다(DB도 한 번 더 막는다)
  // (제보자가 고칠 때는 일정에 원래 있던 사진도 그대로 받는다: 아래에서 다시 거른다)
  let rawImagePaths: string[] = [];
  try {
    const raw: unknown = JSON.parse(text(fd, "image_paths", 4000) || "[]");
    rawImagePaths = Array.isArray(raw) ? raw.filter((p): p is string => typeof p === "string" && p.startsWith("members/") && p.length <= 200).slice(0, 10) : [];
  } catch {
    rawImagePaths = [];
  }
  const imagePaths = rawImagePaths.filter((p) => p.startsWith(`members/${viewer.id}/`));
  if (Object.keys(errors).length) return { ok: false, errors, message: "입력한 내용을 확인해 주세요" };

  const last = (endsOn as string | null) ?? (startsOn as string);
  // 비슷한 일정 확인은 새로 올릴 때만(고칠 때는 이미 올릴 때 확인했다)
  if (!id && fd.get("confirm_duplicate") == null) {
    const { data: near } = await supabase
      .from("schedules")
      .select("id, title, starts_on, ends_on, place_id, schedule_tags(tags(name))")
      .lte("starts_on", last)
      .or(`ends_on.gte.${startsOn},and(ends_on.is.null,starts_on.gte.${startsOn})`)
      .limit(50);
    const dup = (near ?? []).filter(
      (n) => n.id !== id && ((placeId && n.place_id === placeId) || n.schedule_tags.some((st) => st.tags && tagNames.includes(st.tags.name))),
    );
    if (dup.length) {
      return {
        ok: false,
        message: "같은 기간에 비슷한 일정이 이미 있어요. 다른 일정이 맞으면 ‘그래도 올릴게요’를 고르고 다시 올려 주세요",
        duplicates: dup.map((d) => ({ id: d.id, title: d.title, period: d.ends_on ? `${d.starts_on} ~ ${d.ends_on}` : d.starts_on })),
      };
    }
  }

  const visible = text(fd, "status", 20) !== "hidden";
  const values = {
    kind,
    title,
    starts_on: startsOn as string,
    // 하루짜리(종료일이 시작일과 같음)는 종료일을 비워 저장한다(목록·알림이 하루짜리로 다룬다)
    ends_on: endsOn && endsOn !== startsOn ? (endsOn as string) : null,
    image_paths: imagePaths,
    starts_at: startsAt || null,
    month_only: monthOnly,
    place_id: placeId,
    place_text: placeId ? null : placeText || null,
    place_url: placeId ? null : (placeUrl as string | null) || null,
    source_url: (sourceUrl as string | null) || null,
    buy_url: (buyUrl as string | null) || null,
    image_credit: imageCredit || null,
    note,
    perks,
    perk_note: perkNote,
    status: visible ? ("published" as const) : ("draft" as const),
    published_at: visible ? new Date().toISOString() : null,
  };

  let scheduleId = id;
  if (id) {
    const { data: before } = await supabase
      .from("schedules")
      .select("status, published_at, moderated_at, image_paths")
      .eq("id", id)
      .eq("author_id", viewer.id)
      .maybeSingle();
    if (!before) {
      // 내 일정이 아니면: 이 일정을 스레드로 제보한 회원인지 본다(고치기만 된다)
      if (await isScheduleReporter(viewer.profile?.threadsHandle, id)) return saveAsReporter(id, viewer.id, values, rawImagePaths, tagNames);
      return { ok: false, message: "고칠 수 있는 일정이 아니에요" };
    }
    if (before.moderated_at) return { ok: false, message: "신고로 가려진 일정은 고칠 수 없어요. 문의하기로 알려 주세요" };
    if (before.status === "published" && visible) values.published_at = before.published_at;
    const { error } = await supabase.from("schedules").update(values).eq("id", id);
    if (error) return { ok: false, message: error.message.includes("사진") ? error.message : "저장하지 못했어요. 잠시 후 다시 시도해 주세요" };
    // 뺀 사진은 저장소에서도 지운다(내 폴더 사진만)
    const dropped = (before.image_paths ?? []).filter((p) => !imagePaths.includes(p) && p.startsWith(`members/${viewer.id}/`));
    if (dropped.length) await supabase.storage.from("media").remove(dropped);
  } else {
    const { data, error } = await supabase
      .from("schedules")
      .insert({ ...values, author_id: viewer.id })
      .select("id")
      .single();
    if (error?.message.includes("하루에")) return { ok: false, message: error.message };
    if (error || !data) return { ok: false, message: "올리지 못했어요. 잠시 후 다시 시도해 주세요" };
    scheduleId = data.id;
  }

  // 태그: 이미 있는 작품·캐릭터 태그만 단다(새 태그는 운영자가 만든다)
  const tagsSaved = await replaceScheduleTags(supabase, scheduleId!, tagNames);
  // 제보자(운영자 계정만): 공개로 읽히지 않는 표에 따로 둔다
  if (operator) await setScheduleReporter(scheduleId!, reporterHandle);

  updateTag(CONTENT_TAG);
  // 옮기기는 화면이 한다(서버가 다음 화면까지 그려 보내면 응답이 길어져 중간에 끊기며 오류 화면이 뜬 적이 있다).
  // 옮겨 갈 화면의 브라우저 쪽 보관본도 버린다(전에 본 화면이 고치기 전 내용으로 다시 보이지 않게)
  const to = visible ? `/schedule/${scheduleId}` : "/me";
  revalidatePath(to);
  // 일정은 들어갔는데 작품만 못 달았으면 알린다. 새 일정이면 다시 올려도 겹치지 않게 그 일정의 수정 화면으로 옮긴다
  if (!tagsSaved) return id ? { ok: false, message: TAGS_FAILED } : { ok: true, message: TAGS_FAILED, to: `/schedule/${scheduleId}/edit` };
  return { ok: true, message: "저장했어요", to };
}

const TAGS_FAILED = "일정은 저장했지만 작품을 달지 못했어요. 작품을 확인하고 다시 저장해 주세요";

/** 일정의 작품 태그를 바꾼다(이미 있는 작품·캐릭터 태그만). 실패하면 false */
async function replaceScheduleTags(supabase: SupabaseClient<Database>, scheduleId: number, tagNames: string[]) {
  const { data: tags, error } = await supabase.from("tags").select("id").in("name", tagNames).in("kind", ["work", "character"]);
  if (error) return false;
  const { error: clearError } = await supabase.from("schedule_tags").delete().eq("schedule_id", scheduleId);
  if (clearError) return false;
  const ids = (tags ?? []).map((t) => t.id);
  if (!ids.length) return true;
  const { error: insertError } = await supabase.from("schedule_tags").insert(ids.map((tag_id) => ({ schedule_id: scheduleId, tag_id })));
  return !insertError;
}

/**
 * 제보자가 운영자가 올린 일정을 고친다(관리 권한으로 쓴다: 일정 주인이 아니라서 DB 규칙으로는 못 고친다).
 * - 공개·숨김, 제보자 칸은 못 바꾼다. 지울 수도 없다
 * - 고치기 전 내용을 schedule_revisions에 남겨 운영자가 확인하거나 되돌린다
 * - 새로 올린 사진은 일정 주인 폴더로 옮겨 둔다(주인이 나중에 고칠 때 사진 경로 규칙에 걸리지 않게). 뺀 사진은 되돌릴 때를 위해 지우지 않는다
 */
async function saveAsReporter(
  id: number,
  editorId: string,
  values: Record<string, unknown> & { image_paths: string[] },
  rawImagePaths: string[],
  tagNames: string[],
): Promise<MemberScheduleState> {
  const admin = createAdminClient();
  const { data: before } = await admin
    .from("schedules")
    .select("kind, title, starts_on, ends_on, starts_at, month_only, place_id, place_text, place_url, source_url, buy_url, image_credit, note, perks, perk_note, image_paths, status, published_at, moderated_at, author_id, schedule_tags(tags(name))")
    .eq("id", id)
    .maybeSingle();
  if (!before) return { ok: false, message: "고칠 수 있는 일정이 아니에요" };
  if (before.moderated_at) return { ok: false, message: "신고로 가려진 일정은 고칠 수 없어요. 문의하기로 알려 주세요" };

  // 사진: 원래 있던 것은 그대로, 내가 새로 올린 것은 일정 주인 폴더로 복사
  const owner = before.author_id;
  const kept = new Set(before.image_paths ?? []);
  const images: string[] = [];
  for (const p of rawImagePaths) {
    if (kept.has(p)) images.push(p);
    else if (p.startsWith(`members/${editorId}/`)) {
      if (!owner) images.push(p);
      else {
        const to = `members/${owner}/${p.split("/").pop()}`;
        const { error } = await admin.storage.from("media").copy(p, to);
        if (!error) images.push(to);
      }
    }
  }

  const { schedule_tags, status, published_at, moderated_at, author_id, ...snapshot } = before;
  void moderated_at;
  void author_id;
  await saveRevision(id, editorId, { ...snapshot, tags: schedule_tags.flatMap((st) => (st.tags ? [st.tags.name] : [])) });

  const { error } = await admin
    .from("schedules")
    .update({ ...values, image_paths: images, status, published_at })
    .eq("id", id);
  if (error) return { ok: false, message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요" };

  const tagsSaved = await replaceScheduleTags(admin, id, tagNames);

  updateTag(CONTENT_TAG);
  revalidatePath(`/schedule/${id}`);
  if (!tagsSaved) return { ok: false, message: TAGS_FAILED };
  return { ok: true, message: "저장했어요", to: `/schedule/${id}` };
}

/** 일정 화면 "⋯"에서: 이 일정을 내가 제보했는지(수정하기를 보여 줄지) */
export async function canEditAsReporter(id: number): Promise<boolean> {
  const viewer = await getViewer();
  if (!viewer?.profile || viewer.profile.banned) return false;
  return isScheduleReporter(viewer.profile.threadsHandle, id);
}

export async function deleteMemberSchedule(id: number) {
  const viewer = await activeMember();
  const supabase = await createClient();
  const { data: before } = await supabase.from("schedules").select("image_paths").eq("id", id).eq("author_id", viewer.id).maybeSingle();
  const { error } = await supabase.from("schedules").delete().eq("id", id).eq("author_id", viewer.id);
  if (error) throw new Error("삭제하지 못했어요");
  const mine = (before?.image_paths ?? []).filter((p) => p.startsWith(`members/${viewer.id}/`));
  if (mine.length) await supabase.storage.from("media").remove(mine);
  changed();
  // 옮기기는 화면이 한다("삭제했어요"를 띄우고). 내 정보의 보관본도 버린다(지운 일정이 남아 보이지 않게)
  revalidatePath("/me");
  return "/me";
}


/** 신고. 서로 다른 회원 3명이 신고하면 DB가 바로 가린다. 같은 사람이 같은 글을 두 번 신고하면 한 번만 센다 */
export async function reportTarget(kind: "schedule" | "brag" | "note", targetId: number, reason: ReportReason, detail: string) {
  const viewer = await getViewer();
  if (!viewer?.profile) return { ok: false, message: "로그인한 회원만 신고할 수 있어요" };
  if (viewer.profile.banned) return { ok: false, message: "이용이 정지된 계정이에요" };
  if (!(reason in REPORT_REASONS)) return { ok: false, message: "신고 이유를 골라 주세요" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("reports")
    .insert({ target_kind: kind, target_id: targetId, reason, detail: detail.slice(0, 300) });
  if (error?.code === "23505") return { ok: true, message: "이미 신고했어요. 운영자가 확인할게요" };
  if (error?.message.includes("하루에")) return { ok: false, message: error.message };
  if (error) return { ok: false, message: "신고하지 못했어요. 잠시 후 다시 시도해 주세요" };
  changed();
  const what = kind === "schedule" ? "일정" : kind === "brag" ? "굿즈 자랑" : "실시간 소식·후기";
  await notifyOperators({ title: `새 신고 · ${what}`, body: `${REPORT_REASONS[reason]}${detail.trim() ? ` · ${detail.trim().slice(0, 80)}` : ""}`, url: "/admin/reports", tag: "report" });
  return { ok: true, message: "신고했어요. 운영자가 확인할게요" };
}

const POSTER_READS_PER_DAY = 20;
/** 운영자 계정의 하루 안전선(잘못 반복 호출돼도 크레딧이 한꺼번에 나가지 않게) */
const OPERATOR_POSTER_READS_PER_DAY = 300;
const AI_OFF_MESSAGE = "지금은 포스터로 채우기를 쓸 수 없어요. 칸을 직접 채워 주세요";
const squash = (v: string) => v.toLowerCase().replace(/[\s·.,()\-_/]/g, "");

export type PosterFill =
  | { ok: true; guess: PosterGuess; placeId: number | null }
  | { ok: false; message: string; off?: boolean };

/**
 * 포스터로 채우기. 회원이 방금 올린 포스터(자기 폴더의 사진)를 AI가 읽어 일정 칸 후보를 돌려준다.
 * 장소는 이미 있는 장소와 이름이 맞으면 그 id를 함께 돌려준다. 회원당 하루 20번까지(AI가 답한 번만 센다).
 * 키 오류·크레딧 부족이면 AI를 잠시 멈추고 off로 알린다(화면에서 버튼을 숨긴다).
 */
export async function fillFromPoster(path: string): Promise<PosterFill> {
  const viewer = await activeMember();
  if (viewer.profile?.banned) return { ok: false, message: "이용이 정지된 계정이에요" };
  if (!(await posterReadEnabled())) return { ok: false, message: AI_OFF_MESSAGE, off: true };
  if (!path.startsWith(`members/${viewer.id}/`)) return { ok: false, message: "내가 올린 사진만 읽을 수 있어요" };

  const admin = createAdminClient();
  const since = new Date(Date.now() - 86400_000).toISOString();
  // 운영자 본인 회원 계정(profiles.is_operator)은 하루 20번 제한 대신, 크레딧을 지키는 넉넉한 안전선만 둔다
  const [{ count }, { data: me }] = await Promise.all([
    admin.from("ai_poster_reads").select("id", { count: "exact", head: true }).eq("user_id", viewer.id).gte("created_at", since),
    admin.from("profiles").select("is_operator").eq("id", viewer.id).maybeSingle(),
  ]);
  const limit = me?.is_operator ? OPERATOR_POSTER_READS_PER_DAY : POSTER_READS_PER_DAY;
  if ((count ?? 0) >= limit) return { ok: false, message: `포스터로 채우기는 하루 ${limit}번까지 쓸 수 있어요` };

  const { data: file, error } = await admin.storage.from("media").download(path);
  if (error || !file) return { ok: false, message: "사진을 읽지 못했어요" };

  let guess: PosterGuess | null;
  try {
    guess = await readPoster(await file.arrayBuffer(), toSeoulDate(new Date().toISOString()), file.type || "image/jpeg");
  } catch (e) {
    if (e instanceof AiUnavailable) {
      await pauseAi(e.reason);
      return { ok: false, message: AI_OFF_MESSAGE, off: true };
    }
    return { ok: false, message: "포스터를 읽지 못했어요. 잠시 후 다시 해 주세요" };
  }
  // 횟수는 AI가 답한 번만 센다(일정 포스터가 아니라는 답도 한 번)
  await admin.from("ai_poster_reads").insert({ user_id: viewer.id });
  if (!guess) return { ok: false, message: "일정 포스터가 아닌 것 같아요" };

  let placeId: number | null = null;
  if (guess.place) {
    const { data: places } = await admin.from("places").select("id, name, address");
    const want = squash(guess.place);
    const hit = (places ?? []).find((p) => {
      const name = squash(p.name);
      return name.length > 1 && (want.includes(name) || name.includes(want));
    });
    placeId = hit?.id ?? null;
  }
  return { ok: true, guess, placeId };
}
