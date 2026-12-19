"use client";

import { useState } from "react";
import { Button, Dialog, toast } from "@otbon/react";
import { deletePost } from "@/app/admin/actions";

export function DeletePostButton({ id, title }: { id: number; title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" size="sm" onPress={() => setOpen(true)}>
        게시물 삭제하기
      </Button>
      <Dialog
        isOpen={open}
        onOpenChange={setOpen}
        variant="danger"
        title="게시물을 삭제할까요?"
        description={`‘${title}’과 그 안의 아이템·사진을 모두 지워요. 되돌릴 수 없어요.`}
        confirmLabel="삭제하기"
        cancelLabel="취소"
        onConfirm={async () => {
          try {
            await deletePost(id);
          } catch (e) {
            // redirect는 오류처럼 던져지므로 그대로 넘긴다
            if (e instanceof Error && e.message === "삭제하지 못했어요") {
              toast.show({ message: e.message, icon: "error" });
              return;
            }
            throw e;
          }
        }}
      />
    </>
  );
}
