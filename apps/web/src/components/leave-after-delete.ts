"use client";

// 지운 뒤 다른 화면으로 옮기기. 서버가 바로 넘기면(redirect) 다음 화면(내 정보 등)을 그리는 1~2초 동안
// 버튼은 원래대로 돌아오고 아무 표시가 없어 멈춘 것처럼 보인다. 그래서 지우기가 끝나면 바로 "삭제했어요"를 띄우고,
// 맨 위 초록 막대를 켠 채로 화면을 옮긴다.
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@otbon/react";
import { startNavProgress } from "@/components/nav-progress";

/** open: 확인 창이 열렸는지(열리면 옮겨 갈 화면 prefetchTo를 미리 받아 두어 옮기는 시간을 줄인다) */
export function useLeaveAfterDelete(open: boolean, prefetchTo: string) {
  const router = useRouter();
  useEffect(() => {
    if (open) router.prefetch(prefetchTo);
  }, [open, prefetchTo, router]);
  return {
    leave: (to: string, message = "삭제했어요") => {
      toast.show({ message, icon: "success" });
      startNavProgress();
      router.replace(to);
    },
  };
}
