"use client";

// 저장한 일정·찜한 게시물 중 지워졌거나 내려간 것을 이 기기 목록에서 뺀다(로그인했으면 계정에서도 함께 빠진다).
// 저장 목록은 담을 때의 제목·날짜를 그대로 들고 있어서, 그냥 두면 지워진 일정이 계속 보이고 알림도 그 일정을 찾는다.
// 한 번 연 화면에서 한 번만, 계정 맞추기(AccountSync)가 끝난 뒤에 확인한다.
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { savedPosts, savedSchedules } from "@/lib/saved";

export function SavedPrune() {
  useEffect(() => {
    const timer = window.setTimeout(async () => {
      const supabase = createClient();
      const scheduleIds = savedSchedules.getAll().map((s) => s.id);
      if (scheduleIds.length) {
        const { data, error } = await supabase.from("schedules").select("id").in("id", scheduleIds);
        if (!error && data) {
          const alive = new Set(data.map((r) => r.id));
          for (const id of scheduleIds) if (!alive.has(id)) savedSchedules.remove(id);
        }
      }
      const postIds = savedPosts.getAll().map((p) => p.id);
      if (postIds.length) {
        const { data, error } = await supabase.from("posts").select("id").in("id", postIds).eq("status", "published");
        if (!error && data) {
          const alive = new Set(data.map((r) => r.id));
          for (const id of postIds) if (!alive.has(id)) savedPosts.remove(id);
        }
      }
    }, 4000);
    return () => window.clearTimeout(timer);
  }, []);
  return null;
}
