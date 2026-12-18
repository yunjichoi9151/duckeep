"use client";

// 로그인한 회원의 찜·저장·최애를 계정(member_saves)과 맞춘다.
// 1) 로그인하면 계정 목록과 이 기기 목록을 합친다(둘 중 하나에만 있어도 남긴다). 2) 그 뒤로 바뀐 것만 계정에 보낸다.
// 로그아웃해도 이 기기 목록은 그대로 둔다. 화면에는 아무것도 그리지 않는다.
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

      for (const [kind, list] of LISTS) {
        const remote = (data ?? []).filter((r) => r.kind === kind);
        const local = list.getAll();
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
        if (merged.length !== local.length) list.replaceAll(merged as never[]);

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
            if (added.length) {
              void supabase.from("member_saves").upsert(
                added.map((i) => ({ kind, ref: keyOf(i.id), payload: i as unknown as NonNullable<Json> })),
                { onConflict: "user_id,kind,ref" },
              );
            }
            if (removed.length) void supabase.from("member_saves").delete().eq("kind", kind).in("ref", removed);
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
