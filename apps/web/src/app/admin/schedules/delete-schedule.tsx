"use client";

import { useState } from "react";
import { Button, Dialog, toast } from "@otbon/react";
import { useLeaveAfterDelete } from "@/components/leave-after-delete";
import { deleteSchedule } from "@/app/admin/actions";
import { actionErrorMessage, isStaleAction } from "@/lib/stale-action";

export function DeleteScheduleButton({ id, title }: { id: number; title: string }) {
  const [open, setOpen] = useState(false);
  const after = useLeaveAfterDelete(open, "/admin/schedules");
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
        description={`‘${title}’을 지워요. 저장해 둔 방문자의 목록에서도 사라져요. 잠시 내리려면 ‘숨김’으로 저장하세요.`}
        confirmLabel="삭제하기"
        cancelLabel="취소"
        onConfirm={async () => {
          let to: string;
          try {
            to = await deleteSchedule(id);
          } catch (e) {
            // 삭제 뒤 목록으로 넘어가는 것(redirect)은 오류가 아니다
            if (e instanceof Error && !e.message.includes("NEXT_REDIRECT")) toast.show({ message: actionErrorMessage(e, "삭제하지 못했어요"), icon: "error" });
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
