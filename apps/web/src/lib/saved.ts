"use client";

// 찜한 게시물. 로그인 없이 이 기기(브라우저)에만 저장한다. 서버로 보내지 않는다.
import { useSyncExternalStore } from "react";

export type SavedPost = { id: number; href: string; title: string; label: string | null; thumbUrl: string | null; savedAt: string };

const KEY = "duckeep:saved";
const MAX = 200;
const listeners = new Set<() => void>();
let cache: SavedPost[] | null = null;
const EMPTY: SavedPost[] = [];

function read(): SavedPost[] {
  if (cache) return cache;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(parsed)
      ? parsed.filter((p): p is SavedPost => typeof p?.id === "number" && typeof p?.href === "string" && typeof p?.title === "string")
      : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(list: SavedPost[]) {
  cache = list;
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // 저장 공간이 막힌 브라우저(사생활 보호 모드 등): 이번 방문 동안만 기억한다
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** 찜 목록(최근에 찜한 것부터). 서버에서 그릴 때는 빈 목록 */
export function useSavedPosts(): SavedPost[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** 서버에서 그릴 때는 null(아직 모름) */
export function useIsSaved(id: number): boolean | null {
  return useSyncExternalStore(
    subscribe,
    () => read().some((p) => p.id === id),
    () => null,
  );
}

export function toggleSaved(post: Omit<SavedPost, "savedAt">): boolean {
  const list = read();
  if (list.some((p) => p.id === post.id)) {
    write(list.filter((p) => p.id !== post.id));
    return false;
  }
  write([{ ...post, savedAt: new Date().toISOString() }, ...list].slice(0, MAX));
  return true;
}

export function removeSaved(id: number) {
  write(read().filter((p) => p.id !== id));
}
