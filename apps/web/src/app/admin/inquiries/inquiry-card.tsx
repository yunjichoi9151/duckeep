"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Badge, Button, Dialog, toast } from "@otbon/react";
import type { Tables } from "@duckeep/shared";
import { deleteInquiry, setInquiryStatus } from "@/app/admin/actions";
import styles from "./page.module.css";

const KIND_LABEL: Record<string, string> = { fix: "정보 수정", bug: "오류", remove: "내려 주세요", suggest: "제안", other: "기타" };

export function InquiryCard({ inquiry, receivedAt, imageUrls = [] }: { inquiry: Tables<"inquiries">; receivedAt: string; imageUrls?: string[] }) {
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const isNew = inquiry.status === "new";

  const run = (fn: () => Promise<void>, ok: string) =>
    start(async () => {
      try {
        await fn();
        toast.show({ message: ok, icon: "success" });
      } catch {
        toast.show({ message: "처리하지 못했어요", icon: "error" });
      }
    });

  return (
    <li className={`${styles.card} ${isNew ? "" : styles.done}`}>
      <div className={styles.head}>
        <Badge tone={inquiry.kind === "remove" || inquiry.kind === "bug" ? "danger" : inquiry.kind === "fix" ? "warning" : "neutral"}>
          {KIND_LABEL[inquiry.kind] ?? inquiry.kind}
        </Badge>
        {isNew ? <Badge tone="accent">새 문의</Badge> : <Badge tone="success">처리함</Badge>}
        <span className={styles.date}>{receivedAt}</span>
      </div>
      <p className={styles.message}>{inquiry.message}</p>
      {inquiry.page_path ? (
        <p className={styles.meta}>
          보던 화면:{" "}
          <Link href={inquiry.page_path} target="_blank" className={styles.link}>
            {inquiry.page_path}
          </Link>
        </p>
      ) : null}
      {inquiry.reply_to ? <p className={styles.meta}>답장 받을 곳: {inquiry.reply_to}</p> : null}
      {inquiry.device ? <p className={styles.meta}>기기: {inquiry.device}</p> : null}
      {imageUrls.length ? (
        <div className={styles.shots}>
          {imageUrls.map((url) => (
            <a key={url} href={url} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="문의에 붙인 화면 사진" className={styles.shot} />
            </a>
          ))}
        </div>
      ) : null}
      <div className={styles.actions}>
        {isNew ? (
          <Button size="sm" variant="secondary" isPending={pending} onPress={() => run(() => setInquiryStatus(inquiry.id, "done"), "처리함으로 바꿨어요")}>
            처리함
          </Button>
        ) : (
          <Button size="sm" variant="ghost" isPending={pending} onPress={() => run(() => setInquiryStatus(inquiry.id, "new"), "새 문의로 돌렸어요")}>
            새 문의로
          </Button>
        )}
        <Button size="sm" variant="ghost" onPress={() => setConfirming(true)}>
          삭제하기
        </Button>
      </div>
      <Dialog
        isOpen={confirming}
        onOpenChange={setConfirming}
        variant="danger"
        title="문의를 삭제할까요?"
        description="삭제한 문의는 되돌릴 수 없어요."
        confirmLabel="삭제하기"
        cancelLabel="취소"
        onConfirm={() => run(() => deleteInquiry(inquiry.id), "문의를 삭제했어요")}
      />
    </li>
  );
}
