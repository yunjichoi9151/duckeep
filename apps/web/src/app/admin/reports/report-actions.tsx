"use client";

import { useState } from "react";
import { Button, Dialog, toast } from "@otbon/react";
import { decideReport, setMemberBan, type ReportDecision } from "./actions";
import styles from "./page.module.css";

type Props = {
  kind: "schedule" | "brag" | "note";
  id: number;
  exists: boolean;
  author: { id: string; nickname: string; banned: boolean } | null;
};

export function ReportActions({ kind, id, exists, author }: Props) {
  const [pending, setPending] = useState<string | null>(null);
  const [banOpen, setBanOpen] = useState(false);

  async function run(key: string, fn: () => Promise<void>, done: string) {
    setPending(key);
    try {
      await fn();
      toast.show({ message: done, icon: "success" });
    } catch {
      toast.show({ message: "처리하지 못했어요", icon: "error" });
    } finally {
      setPending(null);
    }
  }
  const decide = (d: ReportDecision, done: string) => run(d, () => decideReport(kind, id, d), done);

  return (
    <div className={styles.actions}>
      {exists ? (
        <>
          <Button size="sm" variant="secondary" isPending={pending === "restore"} onPress={() => decide("restore", "다시 공개했어요")}>
            문제없음, 다시 공개
          </Button>
          <Button size="sm" variant="secondary" isPending={pending === "hide"} onPress={() => decide("hide", "가린 채로 뒀어요")}>
            가린 채로 두기
          </Button>
        </>
      ) : null}
      <Button size="sm" variant="ghost" isPending={pending === "dismiss"} onPress={() => decide("dismiss", "신고를 닫았어요")}>
        신고만 닫기
      </Button>
      {author ? (
        <>
          <Button size="sm" variant="ghost" onPress={() => setBanOpen(true)}>
            {author.banned ? `${author.nickname} 정지 풀기` : `${author.nickname} 정지`}
          </Button>
          <Dialog
            isOpen={banOpen}
            onOpenChange={setBanOpen}
            variant={author.banned ? "confirm" : "danger"}
            title={author.banned ? "정지를 풀까요?" : "이 회원을 정지할까요?"}
            description={
              author.banned
                ? `${author.nickname} 님이 다시 일정을 올리고 좋아요·신고를 할 수 있어요.`
                : `${author.nickname} 님은 일정 올리기·좋아요·신고를 못 하고, 로그인하면 바로 로그아웃돼요. 이미 올린 일정은 따로 가려 주세요.`
            }
            confirmLabel={author.banned ? "정지 풀기" : "정지"}
            cancelLabel="취소"
            onConfirm={() => run("ban", () => setMemberBan(author.id, !author.banned), author.banned ? "정지를 풀었어요" : "정지했어요")}
          />
        </>
      ) : null}
    </div>
  );
}
