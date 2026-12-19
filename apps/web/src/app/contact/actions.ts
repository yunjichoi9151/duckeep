"use server";

// 방문자 문의 보내기. 로그인 없이 쓰고, DB에는 넣기만 할 수 있다(RLS). 운영자는 /admin/inquiries에서 본다.
import type { ActionState } from "@/lib/admin-form-types";
import { createPublicClient } from "@/lib/supabase/public";
import { notifyOperators } from "@/lib/operator-notify";
import { getViewer } from "@/lib/member";

const KINDS = ["fix", "bug", "remove", "suggest", "other"] as const;
const KIND_TITLE: Record<string, string> = { fix: "정보 수정", bug: "오류", remove: "내려 주세요·권리 침해", suggest: "제안", other: "기타" };

export async function sendInquiry(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const get = (name: string, max: number) => {
    const v = fd.get(name);
    return typeof v === "string" ? v.trim().slice(0, max) : "";
  };

  // 사람에게는 안 보이는 칸. 채워져 있으면 자동 프로그램으로 보고 보낸 척만 한다
  if (get("website", 200)) return { ok: true, message: "보냈어요" };

  const message = get("message", 2100);
  const errors: Record<string, string> = {};
  if (message.length < 5) errors.message = "다섯 글자 이상 적어 주세요";
  else if (message.length > 2000) errors.message = "2,000자까지 쓸 수 있어요";
  const replyTo = get("reply_to", 120);
  if (replyTo.length > 100) errors.reply_to = "100자까지 쓸 수 있어요";
  if (Object.keys(errors).length) return { ok: false, errors };

  const kindRaw = get("kind", 20);
  const kind = (KINDS as readonly string[]).includes(kindRaw) ? kindRaw : "other";
  const page = get("page_path", 200);
  // 오류 문의일 때만 기기·브라우저·화면 크기를 남긴다(재현용)
  const device = kind === "bug" ? get("device", 300) : "";
  // 오류 문의 사진: 로그인한 회원의 자기 폴더 사진만, 3장까지
  let imagePaths: string[] = [];
  if (kind === "bug") {
    try {
      const raw: unknown = JSON.parse(get("image_paths", 2000) || "[]");
      if (Array.isArray(raw) && raw.length) {
        const viewer = await getViewer();
        const mine = viewer?.profile ? `members/${viewer.id}/` : null;
        imagePaths = mine ? raw.filter((p): p is string => typeof p === "string" && p.startsWith(mine) && p.length <= 200).slice(0, 3) : [];
      }
    } catch {
      imagePaths = [];
    }
  }

  const { error } = await createPublicClient()
    .from("inquiries")
    .insert({ kind, message, reply_to: replyTo || null, device: device || null, image_paths: imagePaths, page_path: page.startsWith("/") && !page.startsWith("//") ? page : null });
  if (error) {
    return {
      ok: false,
      message: error.message.includes("too many") ? "지금 문의가 많아요. 잠시 후 다시 보내 주세요" : "보내지 못했어요. 잠시 후 다시 시도해 주세요",
    };
  }
  await notifyOperators({ title: `새 문의 · ${KIND_TITLE[kind] ?? "기타"}`, body: message.slice(0, 120), url: "/admin/inquiries", tag: "inquiry" });
  return { ok: true, message: "보냈어요" };
}
