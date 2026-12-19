"use client";

import { useState } from "react";
import { Button, Dialog, toast } from "@otbon/react";
import { deletePlace } from "@/app/admin/actions";

export function DeletePlaceButton({ id, name }: { id: number; name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" size="sm" onPress={() => setOpen(true)}>
        장소 삭제하기
      </Button>
      <Dialog
        isOpen={open}
        onOpenChange={setOpen}
        variant="danger"
        title="장소를 삭제할까요?"
        description={`‘${name}’을 지워요. 게시물에서 쓰는 장소는 지울 수 없어요.`}
        confirmLabel="삭제하기"
        cancelLabel="취소"
        onConfirm={async () => {
          const result = await deletePlace(id);
          if (result && !result.ok) toast.show({ message: result.message, icon: "error" });
        }}
      />
    </>
  );
}
