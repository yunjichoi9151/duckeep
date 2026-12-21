"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Dialog, toast } from "@otbon/react";
import { deleteAccount } from "./actions";
import { browserClient } from "@/components/member/use-member";
import { actionErrorMessage, isStaleAction } from "@/lib/stale-action";

export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <>
      <Button variant="ghost" size="sm" onPress={() => setOpen(true)}>
        탈퇴하기
      </Button>
      <Dialog
        isOpen={open}
        onOpenChange={setOpen}
        variant="danger"
        title="탈퇴할까요?"
        description="활동명, 자랑글·실시간 소식, 계정에 저장한 목록·좋아요가 바로 지워지고 되돌릴 수 없어요. 이미 공개된 일정은 작성자 표시 없이 남아요. 이 기기의 저장 목록은 남아요."
        confirmLabel="탈퇴"
        cancelLabel="취소"
        onConfirm={async () => {
          try {
            await deleteAccount();
          } catch (e) {
            if (e instanceof Error && !e.message.includes("NEXT_REDIRECT")) toast.show({ message: actionErrorMessage(e, "탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요"), icon: "error" });
            // 새 배포 때문이면 안내만 하고 끝낸다(오류로 다시 던지지 않는다)
            if (isStaleAction(e)) return;
            throw e;
          }
          // 서버 쿠키는 지웠으니 이 브라우저에 남은 로그인 정보도 지운다(머리글 메뉴가 바로 로그인 전 모습으로). 이 기기의 저장 목록은 남긴다
          await browserClient()
            .auth.signOut({ scope: "local" })
            .catch(() => {});
          toast.show({ message: "탈퇴했어요", icon: "success" });
          router.replace("/");
          router.refresh();
        }}
      />
    </>
  );
}
