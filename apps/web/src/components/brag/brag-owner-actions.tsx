"use client";

// 자기 자랑글이면 지우기 버튼을 보여 준다(서버와 DB가 한 번 더 확인한다).
import { useState } from "react";
import { Button, Dialog, toast } from "@otbon/react";
import { deleteBrag } from "@/app/brag/actions";
import { useMember } from "@/components/member/use-member";

export function BragOwnerActions({ id, authorId, kind = "brag" }: { id: number; authorId: string; kind?: "brag" | "pick" }) {
  const { userId } = useMember();
  const [open, setOpen] = useState(false);
  if (userId !== authorId) return null;
  return (
    <>
      <Button variant="ghost" size="sm" onPress={() => setOpen(true)}>
        지우기
      </Button>
      <Dialog
        isOpen={open}
        onOpenChange={setOpen}
        variant="danger"
        title={kind === "pick" ? "추천템을 지울까요?" : "자랑글을 지울까요?"}
        description="사진과 글이 함께 지워지고 되돌릴 수 없어요."
        confirmLabel="지우기"
        cancelLabel="취소"
        onConfirm={async () => {
          try {
            await deleteBrag(id);
          } catch (e) {
            if (e instanceof Error && !e.message.includes("NEXT_REDIRECT")) toast.show({ message: "지우지 못했어요", icon: "error" });
            throw e;
          }
        }}
      />
    </>
  );
}
