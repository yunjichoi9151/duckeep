"use client";

// 글쓴이 줄 오른쪽 "⋯": 내 글이면 고치기·지우기, 남의 글이면 신고(서버와 DB가 한 번 더 확인한다).
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog, IconButton, Menu, toast } from "@otbon/react";
import { deleteBrag } from "@/app/brag/actions";
import { MoreIcon } from "@/components/icons";
import { ReportButton } from "@/components/member/report-button";
import { useMember } from "@/components/member/use-member";

export function BragOwnerActions({ id, authorId, kind = "brag", path }: { id: number; authorId: string; kind?: "brag" | "pick"; path: string }) {
  const { userId } = useMember();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  if (userId !== authorId) return <ReportButton kind="brag" id={id} path={path} asMenu />;
  return (
    <>
      <Menu
        label="더 보기"
        placement="bottom end"
        trigger={<IconButton icon={<MoreIcon />} accessibilityLabel="더 보기" variant="ghost" />}
        items={[
          { id: "edit", label: "고치기" },
          { id: "delete", label: "지우기" },
        ]}
        onAction={(key) => (key === "edit" ? router.push(`${kind === "pick" ? "/recommend" : "/brag"}/${id}/edit`) : setOpen(true))}
      />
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
