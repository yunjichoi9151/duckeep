"use client";

// 브라우저에서 지금 로그인한 회원 id를 알려 준다. 로그인 쿠키가 없으면 서버에 묻지 않는다.
// 회원 기능이 꺼져 있으면(MEMBERS_ENABLED=false) 늘 null.
import { useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import { MEMBERS_ENABLED } from "@/lib/login-config";

type State = { ready: boolean; userId: string | null };

let client: ReturnType<typeof createClient> | null = null;
let state: State = { ready: !MEMBERS_ENABLED, userId: null };
const listeners = new Set<() => void>();
let started = false;

export function browserClient() {
  client ??= createClient();
  return client;
}

function set(next: State) {
  state = next;
  listeners.forEach((l) => l());
}

function start() {
  if (started || !MEMBERS_ENABLED) return;
  started = true;
  const supabase = browserClient();
  // getSession은 이 기기에 저장된 로그인 정보만 읽는다(서버에 묻지 않음). 화면 표시용이고, 저장은 DB의 RLS가 확인한다
  supabase.auth.getSession().then(({ data }) => set({ ready: true, userId: data.session?.user.id ?? null }));
  supabase.auth.onAuthStateChange((_event, session) => set({ ready: true, userId: session?.user.id ?? null }));
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const SERVER: State = { ready: false, userId: null };

export function useMember(): State {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER,
  );
}
