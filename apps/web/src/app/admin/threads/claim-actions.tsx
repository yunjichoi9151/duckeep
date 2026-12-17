"use client";

// 인증 요청 한 줄 오른쪽: 확인하고 붙이기 / 돌려보내기
import { useState } from "react";
import { Button, toast } from "@otbon/react";
import { approveClaim, rejectClaim } from "./actions";

export function ClaimActions({ userId, handle }: { userId: string; handle: string }) {
  const [busy, setBusy] = useState<"ok" | "no" | null>(null);
  const run = async (kind: "ok" | "no") => {
    setBusy(kind);
    try {
      await (kind === "ok" ? approveClaim(userId) : rejectClaim(userId));
      toast.show({ message: kind === "ok" ? `@${handle}을 붙였어요` : "돌려보냈어요", icon: "success" });
    } catch {
      toast.show({ message: "처리하지 못했어요", icon: "error" });
    } finally {
      setBusy(null);
    }
  };
  return (
    <span style={{ display: "inline-flex", gap: 6 }}>
      <Button size="sm" isPending={busy === "ok"} isDisabled={!!busy} onPress={() => run("ok")}>
        붙이기
      </Button>
      <Button size="sm" variant="ghost" isPending={busy === "no"} isDisabled={!!busy} onPress={() => run("no")}>
        돌려보내기
      </Button>
    </span>
  );
}
