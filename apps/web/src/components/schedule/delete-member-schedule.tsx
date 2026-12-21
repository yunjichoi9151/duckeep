"use client";

import { useState } from "react";
import { Button, Dialog, toast } from "@otbon/react";
import { useLeaveAfterDelete } from "@/components/leave-after-delete";
import { deleteMemberSchedule } from "@/app/schedule/actions";
import { actionErrorMessage, isStaleAction } from "@/lib/stale-action";

export function DeleteMemberSchedule({ id, title }: { id: number; title: string }) {
  const [open, setOpen] = useState(false);
  const after = useLeaveAfterDelete(open, "/me");
  return (
    <>
      <Button variant="ghost" size="sm" onPress={() => setOpen(true)}>
        일정 삭제하기
      </Button>
      <Dialog
        isOpen={open}
        onOpenChange={setOpen}
        variant="danger"
        title="일정을 삭제할까요?"
        description={`‘${title}’을 삭제해요. 되돌릴 수 없어요.`}
        confirmLabel="삭제하기"
        cancelLabel="취소"
        onConfirm={async () => {
          let to: string;
          try {
            to = await deleteMemberSchedule(id);
          } catch (e) {
            if (e instanceof Error && !e.message.includes("NEXT_REDIRECT")) toast.show({ message: actionErrorMessage(e, "지우지 못했어요"), icon: "error" });
            // 새 배포 때문이면 안내만 하고 끝낸다(오류로 다시 던지지 않는다)
            if (isStaleAction(e)) return;
            throw e;
          }
          after.leave(to);
        }}
      />
    </>
  );
}
