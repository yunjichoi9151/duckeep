"use client";

import { useState } from "react";
import { Button, toast } from "@otbon/react";
import { approveThreadsClaim, rejectThreadsClaim } from "./actions";
import styles from "../reports/page.module.css";

export function ThreadsClaimActions({ userId }: { userId: string }) {
  const [pending, setPending] = useState<"approve" | "reject" | null>(null);
  async function run(kind: "approve" | "reject") {
    setPending(kind);
    try {
      await (kind === "approve" ? approveThreadsClaim(userId) : rejectThreadsClaim(userId));
      toast.show({ message: kind === "approve" ? "승인했어요" : "반려했어요", icon: "success" });
    } catch {
      toast.show({ message: "처리하지 못했어요", icon: "error" });
    } finally {
      setPending(null);
    }
  }
  return (
    <div className={styles.actions}>
      <Button size="sm" isPending={pending === "approve"} isDisabled={!!pending} onPress={() => run("approve")}>
        코드 확인, 승인
      </Button>
      <Button size="sm" variant="ghost" isPending={pending === "reject"} isDisabled={!!pending} onPress={() => run("reject")}>
        반려
      </Button>
    </div>
  );
}
