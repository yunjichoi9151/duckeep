"use server";

// 방문자 문의 보내기. 로그인 없이 쓰고, DB에는 넣기만 할 수 있다(RLS). 운영자는 /admin/inquiries에서 본다.
import type { ActionState } from "@/lib/admin-form-types";
import { createPublicClient } from "@/lib/supabase/public";

const KINDS = ["fix", "remove", "suggest", "other"] as const;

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

  const { error } = await createPublicClient()
    .from("inquiries")
    .insert({ kind, message, reply_to: replyTo || null, page_path: page.startsWith("/") && !page.startsWith("//") ? page : null });
  if (error) {
    return {
      ok: false,
      message: error.message.includes("too many") ? "지금 문의가 많아요. 잠시 후 다시 보내 주세요" : "보내지 못했어요. 잠시 후 다시 시도해 주세요",
    };
  }
  return { ok: true, message: "보냈어요" };
}
