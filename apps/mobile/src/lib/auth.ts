// 앱 로그인(카카오·네이버). 웹 서버의 로그인 흐름을 앱 안 브라우저로 열고, 일회용 코드를 받아 이 기기에 로그인한다.
// 흐름과 보안 설명은 apps/web/src/lib/app-login.ts. 이름·사진·이메일은 받지 않는다.
import type { Session } from "@supabase/supabase-js";
import * as Crypto from "expo-crypto";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState, useSyncExternalStore } from "react";
import { SITE_URL, supabase } from "./supabase";

export type LoginProvider = "kakao" | "naver";

const toB64url = (b64: string) => b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const bytesToB64url = (bytes: Uint8Array) => toB64url(btoa(String.fromCharCode(...bytes)));

/** 성공하면 null, 실패하면 보여 줄 말. 사용자가 창을 닫으면 "cancel" */
export async function signInWith(provider: LoginProvider): Promise<null | "cancel" | string> {
  const verifier = bytesToB64url(Crypto.getRandomBytes(32));
  const challenge = toB64url(await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, { encoding: Crypto.CryptoEncoding.BASE64 }));
  const redirect = Linking.createURL("auth");
  const start = `${SITE_URL}/auth/${provider}/start?app=${challenge}&redirect=${encodeURIComponent(redirect)}`;

  const result = await WebBrowser.openAuthSessionAsync(start, redirect);
  if (result.type !== "success") return "cancel";

  const { queryParams } = Linking.parse(result.url);
  const code = typeof queryParams?.code === "string" ? queryParams.code : null;
  if (!code) return "로그인하지 못했어요. 다시 시도해 주세요.";

  try {
    const res = await fetch(`${SITE_URL}/api/app-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, verifier }),
    });
    const body = (await res.json()) as { token_hash?: string };
    if (!res.ok || !body.token_hash) return "로그인하지 못했어요. 다시 시도해 주세요.";
    const { error } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: body.token_hash });
    if (error) return "로그인하지 못했어요. 다시 시도해 주세요.";
  } catch {
    return "인터넷 연결을 확인하고 다시 시도해 주세요.";
  }

  // 정지된 회원이면 바로 로그아웃
  const { data } = await supabase.auth.getUser();
  if (data.user) {
    const { data: profile } = await supabase.from("profiles").select("banned_at").eq("id", data.user.id).maybeSingle();
    if (profile?.banned_at) {
      await supabase.auth.signOut();
      return "이용이 정지된 계정이에요. 문의하기로 알려 주세요.";
    }
  }
  return null;
}

export function signOut() {
  return supabase.auth.signOut();
}

// 로그인 상태: 앱 전체가 한 값을 본다
let current: Session | null | undefined = undefined; // undefined = 아직 모름
const listeners = new Set<() => void>();
supabase.auth.getSession().then(({ data }) => {
  current = data.session;
  listeners.forEach((l) => l());
});
supabase.auth.onAuthStateChange((_event, session) => {
  current = session;
  listeners.forEach((l) => l());
});

/** 로그인 세션. undefined면 아직 확인 중 */
export function useSession(): Session | null | undefined {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
}

export type MyProfile = { id: string; nickname: string; threadsHandle: string | null };

/** 내 회원 정보. undefined = 확인 중, null = 아직 가입 마무리 전 */
export function useMyProfile(session: Session | null | undefined) {
  const [profile, setProfile] = useState<MyProfile | null | undefined>(undefined);
  const [version, setVersion] = useState(0);
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) {
      setProfile(undefined);
      return;
    }
    let alive = true;
    supabase
      .from("profiles")
      .select("id, nickname, threads_handle")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (alive) setProfile(data ? { id: data.id, nickname: data.nickname, threadsHandle: data.threads_handle } : null);
      });
    return () => {
      alive = false;
    };
  }, [userId, version]);
  return { profile, reload: () => setVersion((v) => v + 1) };
}
