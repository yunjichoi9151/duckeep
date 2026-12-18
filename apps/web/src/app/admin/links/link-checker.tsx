"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Badge, Button, EmptyState } from "@otbon/react";
import { checkLinks, type LinkCheck } from "@/app/admin/actions";
import styles from "../inquiries/page.module.css";

const TONE = { ok: "success", broken: "danger", unknown: "warning" } as const;
const LABEL = { ok: "정상", broken: "끊김", unknown: "직접 확인" } as const;

export function LinkChecker() {
  const [results, setResults] = useState<LinkCheck[] | null>(null);
  const [pending, start] = useTransition();

  const run = () => start(async () => setResults(await checkLinks()));
  const problems = results?.filter((r) => r.result !== "ok").length ?? 0;

  return (
    <>
      <Button onPress={run} isPending={pending} isFullWidth size="lg">
        {results ? "다시 점검하기" : "점검 시작"}
      </Button>
      {results ? (
        results.length ? (
          <>
            <p className={styles.note} role="status">
              링크 {results.length}개 중 {problems ? `${problems}개를 확인해 주세요.` : "모두 열려요."}
            </p>
            <ul className={styles.list}>
              {results.map((r) => (
                <li key={r.itemId} className={styles.card}>
                  <div className={styles.head}>
                    <Badge tone={TONE[r.result]}>{LABEL[r.result]}</Badge>
                    <span className={styles.meta}>{r.detail}</span>
                  </div>
                  <p className={styles.message}>{r.title}</p>
                  <p className={styles.meta}>
                    <a href={r.url} target="_blank" rel="noopener noreferrer" className={styles.link}>
                      링크 열기
                    </a>{" "}
                    ·{" "}
                    <Link href={`/admin/posts/${r.postId}`} className={styles.link}>
                      {r.postTitle} 수정하기
                    </Link>
                  </p>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <EmptyState title="점검할 링크가 없어요" description="공개한 게시물의 아이템 링크만 점검해요." />
        )
      ) : null}
    </>
  );
}
