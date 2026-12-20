"use client";

import { useTransition } from "react";
import { Button, toast } from "@otbon/react";
import { markRevisionReviewed, revertRevision } from "./actions";

export function RevisionActions({ id }: { id: number }) {
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<void>, message: string) =>
    start(async () => {
      try {
        await fn();
        toast.show({ message });
      } catch {
        toast.show({ message: "처리하지 못했어요", icon: "error" });
      }
    });
  return (
    <span style={{ display: "inline-flex", gap: 8 }}>
      <Button size="sm" variant="outline" isPending={pending} onPress={() => run(() => revertRevision(id), "고치기 전으로 되돌렸어요")}>
        되돌리기
      </Button>
      <Button size="sm" isPending={pending} onPress={() => run(() => markRevisionReviewed(id), "확인했어요")}>
        확인
      </Button>
    </span>
  );
}
