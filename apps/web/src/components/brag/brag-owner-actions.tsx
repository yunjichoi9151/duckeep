"use client";

// 글쓴이 줄 오른쪽 "⋯": 내 글이면 수정하기·삭제하기, 남의 글이면 신고(서버와 DB가 한 번 더 확인한다).
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog, IconButton, Menu, toast } from "@otbon/react";
import { useLeaveAfterDelete } from "@/components/leave-after-delete";
import { deleteBrag } from "@/app/goods/actions";
import { MoreIcon } from "@/components/icons";
import { ReportButton } from "@/components/member/report-button";
import { useMember } from "@/components/member/use-member";
import { actionErrorMessage, isStaleAction } from "@/lib/stale-action";

export function BragOwnerActions({ id, authorId, kind = "brag", path }: { id: number; authorId: string; kind?: "brag" | "pick"; path: string }) {
  const { userId } = useMember();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const after = useLeaveAfterDelete(open, "/me");
  if (userId !== authorId) return <ReportButton kind="brag" id={id} path={path} asMenu />;
  return (
    <>
      <Menu
        label="더 보기"
        placement="bottom end"
        trigger={<IconButton icon={<MoreIcon />} accessibilityLabel="더 보기" variant="ghost" />}
        items={[
          { id: "edit", label: "수정하기" },
          { id: "delete", label: "삭제하기" },
        ]}
        onAction={(key) => (key === "edit" ? router.push(`${kind === "pick" ? "/recommend" : "/goods"}/${id}/edit`) : setOpen(true))}
      />
      <Dialog
        isOpen={open}
        onOpenChange={setOpen}
        variant="danger"
        title={kind === "pick" ? "추천템을 삭제할까요?" : "자랑글을 삭제할까요?"}
        description="사진과 글이 함께 삭제되고 되돌릴 수 없어요."
        confirmLabel="삭제하기"
        cancelLabel="취소"
        onConfirm={async () => {
          let to: string;
          try {
            to = await deleteBrag(id);
          } catch (e) {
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
