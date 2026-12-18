"use server";

// 회원이 일정을 올리고·고치고·지우고, 일정을 신고한다.
// 로그인한 회원의 권한으로 저장하고, DB가 한 번 더 막는다(자기 일정만, 하루 10개, 신고로 가려진 일정은 다시 공개 불가).
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { linkProblem, SCHEDULE_KINDS } from "@duckeep/shared";
import { oneOf, optionalDate, optionalUrl, text, type ActionState } from "@/lib/admin-form";
import { getViewer } from "@/lib/member";
import { REPORT_REASONS, type ReportReason } from "@/lib/report-reasons";
import { CONTENT_TAG } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { lookupNaverPlace } from "@/lib/naver-place";
import { parsePerks } from "@/lib/perks";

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

/** 일정 올리기의 "새 장소 추가": 네이버지도 링크로 이름·주소를 불러와 보여 준다(저장은 일정을 저장할 때) */
export async function previewNaverPlace(url: string): Promise<{ ok: true; name: string; address: string } | { ok: false; message: string }> {
  const viewer = await activeMember();
  if (viewer.profile?.banned) return { ok: false, message: "이용이 정지된 계정이에요" };
  const place = await lookupNaverPlace(url);
  if (!place) return { ok: false, message: "장소를 불러오지 못했어요. 네이버지도의 ‘공유 → 링크 복사’ 주소인지 확인해 주세요" };
  return { ok: true, name: place.name, address: place.address };
}

/** 네이버지도 링크의 장소를 찾거나 새로 넣고 그 id를 돌려준다. 같은 플레이스·같은 이름이 이미 있으면 그걸 쓴다 */
async function placeFromNaverLink(url: string, userId: string): Promise<number | null> {
  const place = await lookupNaverPlace(url);
  if (!place) return null;
  const admin = createAdminClient();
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
  // 출처 링크는 선택: 공식 공지가 아니어도(SNS·커뮤니티 글) 된다. 확인은 신고로 한다
  const sourceUrl = optionalUrl(fd, "source_url");
  if (sourceUrl === false) errors.source_url = "https://로 시작하는 주소를 넣어 주세요";
  // 구매처(신상품 판매 페이지 등)는 넣을 수 있다. 제휴(수수료) 링크·단축 주소는 받지 않는다(lib: linkProblem)
  const buyUrl = optionalUrl(fd, "buy_url");
  if (buyUrl === false) errors.buy_url = "https://로 시작하는 주소를 넣어 주세요";
  else if (buyUrl && linkProblem(buyUrl)) errors.buy_url = linkProblem(buyUrl)!;
  let placeId = Number(text(fd, "place_id", 20)) || null;
  // 목록에 없는 장소: 네이버지도 링크로 새로 더한다
  const newPlaceUrl = text(fd, "new_place_url", 500);
  if (!placeId && newPlaceUrl) {
    placeId = await placeFromNaverLink(newPlaceUrl, viewer.id);
    if (!placeId) errors.place_id = "장소를 불러오지 못했어요. 링크를 다시 확인하거나 이름만 적어 주세요";
  }
  const placeText = text(fd, "place_text", 200);
  if (placeText.length > 100) errors.place_text = "100자까지 쓸 수 있어요";
  const placeUrl = optionalUrl(fd, "place_url");
  if (placeUrl === false) errors.place_url = "https://로 시작하는 지도 주소를 넣어 주세요";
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
  let imagePaths: string[] = [];
  try {
    const raw: unknown = JSON.parse(text(fd, "image_paths", 4000) || "[]");
    imagePaths = Array.isArray(raw)
      ? raw.filter((p): p is string => typeof p === "string" && p.startsWith(`members/${viewer.id}/`) && p.length <= 200).slice(0, 10)
      : [];
  } catch {
    imagePaths = [];
  }
  if (Object.keys(errors).length) return { ok: false, errors, message: "입력한 내용을 확인해 주세요" };

  const last = (endsOn as string | null) ?? (startsOn as string);
  if (fd.get("confirm_duplicate") == null) {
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
    place_id: placeId,
    place_text: placeId ? null : placeText || null,
    place_url: placeId ? null : (placeUrl as string | null) || null,
    source_url: (sourceUrl as string | null) || null,
    buy_url: (buyUrl as string | null) || null,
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
    if (!before) return { ok: false, message: "고칠 수 있는 일정이 아니에요" };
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
  const { data: tags } = await supabase.from("tags").select("id").in("name", tagNames).in("kind", ["work", "character"]);
  await supabase.from("schedule_tags").delete().eq("schedule_id", scheduleId!);
  const ids = (tags ?? []).map((t) => t.id);
  if (ids.length) await supabase.from("schedule_tags").insert(ids.map((tag_id) => ({ schedule_id: scheduleId!, tag_id })));

  changed();
  redirect(visible ? `/schedule/${scheduleId}` : "/me");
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
  redirect("/me");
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
  return { ok: true, message: "신고했어요. 운영자가 확인할게요" };
}
