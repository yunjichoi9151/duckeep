"use client";

import { useState } from "react";
import { Button, toast } from "@otbon/react";
import { decideWorkRequest } from "./request-actions";
import styles from "../posts/[id]/page.module.css";

export function WorkRequests({ requests }: { requests: { name: string; count: number }[] }) {
  const [pending, setPending] = useState<string | null>(null);
  async function run(name: string, accept: boolean) {
    setPending(`${name}:${accept}`);
    try {
      await decideWorkRequest(name, accept);
      toast.show({ message: accept ? `‘${name}’ 작품을 만들었어요` : "요청을 닫았어요", icon: "success" });
    } catch {
      toast.show({ message: "처리하지 못했어요", icon: "error" });
    } finally {
      setPending(null);
    }
  }
  return (
    <ul className={styles.requestList}>
      {requests.map((r) => (
        <li key={r.name} className={styles.requestRow}>
          <span>
            <b>{r.name}</b> · 요청 {r.count}명
          </span>
          <span className={styles.requestButtons}>
            <Button size="sm" variant="secondary" isPending={pending === `${r.name}:true`} onPress={() => void run(r.name, true)}>
              작품으로 만들기
            </Button>
            <Button size="sm" variant="neutral" isPending={pending === `${r.name}:false`} onPress={() => void run(r.name, false)}>
              닫기
            </Button>
          </span>
        </li>
      ))}
    </ul>
  );
}
