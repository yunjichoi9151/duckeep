// 이 기기(브라우저)에 저장하는 목록(찜한 게시물·저장한 일정·즐겨찾기한 최애).
// 로그인하지 않으면 서버로 보내지 않는다. 로그인한 회원은 AccountSync가 계정과 맞춘다. 같은 기기의 다른 탭에서 바꾸면 따라 바뀐다.
import { useSyncExternalStore } from "react";

export type LocalListItem = { id: number | string; savedAt: string };

export function createLocalList<T extends LocalListItem>(key: string, isValid: (v: unknown) => v is T, max = 200) {
  const listeners = new Set<() => void>();
  let cache: T[] | null = null;
  const EMPTY: T[] = [];

  function read(): T[] {
    if (cache) return cache;
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
      cache = Array.isArray(parsed) ? parsed.filter(isValid) : [];
    } catch {
      cache = [];
    }
    return cache;
  }

  function write(list: T[]) {
    cache = list.slice(0, max);
    try {
      localStorage.setItem(key, JSON.stringify(cache));
    } catch {
      // 저장 공간이 막힌 브라우저(사생활 보호 모드 등): 이번 방문 동안만 기억한다
    }
    listeners.forEach((l) => l());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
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

  return {
    /** 바뀔 때 알림 받기(계정 동기화에서 쓴다). 그만 받는 함수를 돌려준다 */
    subscribe,
    /** 최근에 담은 것부터. 서버에서 그릴 때는 빈 목록 */
    useList: (): T[] => useSyncExternalStore(subscribe, read, () => EMPTY),
    /** 서버에서 그릴 때는 null(아직 모름) */
    useHas: (id: T["id"]): boolean | null =>
      useSyncExternalStore(
        subscribe,
        () => read().some((p) => p.id === id),
        () => null,
      ),
    getAll: read,
    /** 담겨 있으면 빼고, 없으면 담는다. 담았으면 true */
    toggle(item: Omit<T, "savedAt">): boolean {
      const list = read();
      if (list.some((p) => p.id === item.id)) {
        write(list.filter((p) => p.id !== item.id));
        return false;
      }
      write([{ ...item, savedAt: new Date().toISOString() } as T, ...list]);
      return true;
    },
    /** 담긴 것의 값을 바꾼다(없으면 그대로) */
    update(id: T["id"], patch: Partial<Omit<T, "id" | "savedAt">>) {
      const list = read();
      if (!list.some((p) => p.id === id)) return;
      write(list.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    },
    remove(id: T["id"]) {
      write(read().filter((p) => p.id !== id));
    },
    /** 계정에서 받아 온 목록으로 바꾼다(로그인한 회원) */
    replaceAll(list: T[]) {
      write(list);
    },
  };
}
