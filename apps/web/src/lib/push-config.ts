// 웹 알림 켜기·끄기. 회원 기능이 켜져 있고 VAPID 공개 키가 있으면 켜진다(브라우저·서버 공용).
// 공개 키는 브라우저가 구독할 때 쓰는 값이라 NEXT_PUBLIC으로 둔다. 짝이 되는 비밀 키(VAPID_PRIVATE_KEY)는 서버에만 둔다.
import { MEMBERS_ENABLED } from "@/lib/login-config";

export const PUSH_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
export const PUSH_ENABLED = MEMBERS_ENABLED && PUSH_PUBLIC_KEY.length > 0;

/** 알림 한 통에 담는 내용(서비스 워커 public/sw.js가 읽는다) */
export type PushPayload = { title: string; body: string; url: string; tag?: string };

export type PushDevice = "android" | "ios" | "desktop" | "other";
