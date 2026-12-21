"use client";

// 일정 제목 옆 "⋯": 내가 올린 일정이면 수정하기·삭제하기, 아니면 신고(서버와 DB가 한 번 더 확인한다).
// 운영자가 정리한 일정(올린 회원 없음)은 신고만 있다. 스레드로 이 일정을 제보한 회원에게는 수정하기만 보인다.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog, IconButton, Menu, toast } from "@otbon/react";
import { useLeaveAfterDelete } from "@/components/leave-after-delete";
import { canEditAsReporter, deleteMemberSchedule } from "@/app/schedule/actions";
import { MoreIcon } from "@/components/icons";
import { ReportButton } from "@/components/member/report-button";
import { useMember } from "@/components/member/use-member";
import { actionErrorMessage, isStaleAction } from "@/lib/stale-action";

export function ScheduleOwnerActions({ id, authorId, title, path }: { id: number; authorId: string | null; title: string; path: string }) {
  const { userId } = useMember();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const after = useLeaveAfterDelete(open, "/me");
  const isOwner = !!authorId && userId === authorId;
  const [reporter, setReporter] = useState<{ id: number; ok: boolean } | null>(null);
  useEffect(() => {
    if (!userId || isOwner) return;
    let live = true;
    canEditAsReporter(id)
      .then((ok) => live && setReporter({ id, ok }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [id, userId, isOwner]);
  if (!isOwner && reporter?.id === id && reporter.ok)
    return (
      <Menu
        label="더 보기"
        placement="bottom end"
        trigger={<IconButton icon={<MoreIcon />} accessibilityLabel="더 보기" variant="ghost" />}
        items={[{ id: "edit", label: "수정하기" }]}
        onAction={() => router.push(`/schedule/${id}/edit`)}
      />
    );
  if (!isOwner) return <ReportButton kind="schedule" id={id} path={path} asMenu />;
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
        onAction={(key) => (key === "edit" ? router.push(`/schedule/${id}/edit`) : setOpen(true))}
      />
      <Dialog
        isOpen={open}
        onOpenChange={setOpen}
        variant="danger"
        title="일정을 삭제할까요?"
        description={`‘${title}’과 달린 실시간 소식·후기가 함께 삭제되고 되돌릴 수 없어요.`}
        confirmLabel="삭제하기"
        cancelLabel="취소"
        onConfirm={async () => {
          let to: string;
          try {
            to = await deleteMemberSchedule(id);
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
