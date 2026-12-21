"use client";

// 로그인한 회원의 찜·저장·최애를 계정(member_saves)과 맞춘다.
// 1) 로그인하면 계정 목록과 이 기기 목록을 합친다(둘 중 하나에만 있어도 남긴다). 2) 그 뒤로 바뀐 것만 계정에 보낸다.
// 단, 이 기기 목록이 다른 계정과 맞춰 둔 것이면(같은 기기에서 계정을 바꿔 로그인) 합치지 않고 이번 계정 목록으로 바꾼다.
// 그러지 않으면 앞 계정의 저장이 뒤 계정으로 넘어가 섞인다. 로그인하지 않고 담아 둔 것(주인 없음)만 계정에 합친다.
// 로그아웃하면 이 기기 목록을 비운다(계정에 남아 있으니 다시 로그인하면 돌아온다). 화면에는 아무것도 그리지 않는다.
import { useEffect } from "react";
import type { Json } from "@duckeep/shared";
import type { LocalListItem } from "@/lib/local-list";
import { favoriteTags, savedPosts, savedSchedules } from "@/lib/saved";
import { browserClient, useMember } from "./use-member";

type Kind = "post" | "schedule" | "tag";
type AnyList = {
  subscribe: (l: () => void) => () => void;
  getAll: () => LocalListItem[];
  replaceAll: (list: never[]) => void;
};

const LISTS: [Kind, AnyList][] = [
  ["post", savedPosts as unknown as AnyList],
  ["schedule", savedSchedules as unknown as AnyList],
  ["tag", favoriteTags as unknown as AnyList],
];

const keyOf = (id: number | string) => String(id);

/** 이 기기 목록을 마지막으로 맞춘 계정 */
const OWNER_KEY = "duckeep:saves-owner";

function readOwner(): string | null {
  try {
    return localStorage.getItem(OWNER_KEY);
  } catch {
    return null;
  }
}

function writeOwner(id: string | null) {
  try {
    if (id) localStorage.setItem(OWNER_KEY, id);
    else localStorage.removeItem(OWNER_KEY);
  } catch {
    // 저장소를 못 쓰는 브라우저는 넘어간다
  }
}

/** 로그아웃할 때: 이 기기의 찜·저장·최애를 비운다(다른 계정으로 로그인했을 때 섞이지 않게) */
export function clearDeviceSaves() {
  for (const [, list] of LISTS) list.replaceAll([] as never[]);
  writeOwner(null);
}

export function AccountSync() {
  const { userId } = useMember();

  useEffect(() => {
    if (!userId) return;
    const supabase = browserClient();
    let alive = true;
    const unsubs: (() => void)[] = [];

    (async () => {
      const { data, error } = await supabase.from("member_saves").select("kind, ref, payload, created_at");
      if (error || !alive) return;
      // 다른 계정과 맞춰 둔 목록이면 이 기기 쪽은 버리고 이번 계정 목록만 쓴다
      const owner = readOwner();
      const foreign = owner !== null && owner !== userId;

      for (const [kind, list] of LISTS) {
        const remote = (data ?? []).filter((r) => r.kind === kind);
        const local = foreign ? [] : list.getAll();
        const localKeys = new Set(local.map((i) => keyOf(i.id)));
        const merged: LocalListItem[] = [...local];
        for (const r of remote) {
          if (localKeys.has(r.ref)) continue;
          const payload = (r.payload ?? {}) as Record<string, unknown>;
          merged.push({ ...payload, id: kind === "tag" ? r.ref : Number(r.ref), savedAt: (payload.savedAt as string) ?? r.created_at });
        }
        merged.sort((a, b) => b.savedAt.localeCompare(a.savedAt));

        // 이 기기에만 있던 것은 계정에 올린다
        const remoteKeys = new Set(remote.map((r) => r.ref));
        const upload = local.filter((i) => !remoteKeys.has(keyOf(i.id)));
        if (upload.length) {
          await supabase.from("member_saves").upsert(
            upload.map((i) => ({ kind, ref: keyOf(i.id), payload: i as unknown as NonNullable<Json> })),
            { onConflict: "user_id,kind,ref" },
          );
        }
        if (!alive) return;
        if (foreign || merged.length !== local.length) list.replaceAll(merged as never[]);

        writeOwner(userId);

        // 이후 바뀐 것만 보낸다
        let known = new Map(list.getAll().map((i) => [keyOf(i.id), i]));
        unsubs.push(
          list.subscribe(() => {
            const now = new Map(list.getAll().map((i) => [keyOf(i.id), i]));
            // 새로 담은 것과 값이 바뀐 것(밤 알림 선택 등)
            const added = [...now.entries()]
              .filter(([k, i]) => !known.has(k) || JSON.stringify(known.get(k)) !== JSON.stringify(i))
              .map(([, i]) => i);
            const removed = [...known.keys()].filter((k) => !now.has(k));
            known = now;
            // supabase 요청은 then을 붙여야 실제로 보내진다(그냥 부르기만 하면 아무것도 안 간다.
            // 그래서 이 기기에서 뺀 것이 계정에는 남아, 다음에 열 때 다시 합쳐져 돌아왔다)
            if (added.length) {
              supabase
                .from("member_saves")
                .upsert(
                  added.map((i) => ({ kind, ref: keyOf(i.id), payload: i as unknown as NonNullable<Json> })),
                  { onConflict: "user_id,kind,ref" },
                )
                .then(
                  () => {},
                  () => {},
                );
            }
            if (removed.length) {
              supabase
                .from("member_saves")
                .delete()
                .eq("kind", kind)
                .in("ref", removed)
                .then(
                  () => {},
                  () => {},
                );
            }
          }),
        );
      }
    })();

    return () => {
      alive = false;
      unsubs.forEach((u) => u());
    };
  }, [userId]);

  return null;
}
