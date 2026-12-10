"use client";

import { useTransition } from "react";
import { Button, toast } from "@otbon/react";
import { cleanUnusedMedia } from "@/app/admin/actions";

export function CleanMedia() {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="outline"
      isPending={pending}
      onPress={() =>
        start(async () => {
          const r = await cleanUnusedMedia();
          toast.show({ message: r.message, icon: r.ok ? "success" : "error" });
        })
      }
    >
      쓰지 않는 사진 정리
    </Button>
  );
}
