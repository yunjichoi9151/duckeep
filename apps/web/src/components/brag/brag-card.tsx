import Link from "next/link";
import type { RankedBrag } from "@/lib/brag-rank";
import { HeartIcon } from "@/components/icons";
import { AuthorText } from "@/components/member/author-name";
import styles from "./brag-card.module.css";

/** 자랑 첫 줄(제목처럼 쓴다) */
export const bragHeadline = (body: string) => body.split("\n")[0]?.trim() || "굿즈 자랑";

// 자랑 카드: 사진(4:5) · 첫 줄(카드 제목 15/21) · 활동명 · 좋아요(카드 보조 13/18)
export function BragCard({ brag }: { brag: RankedBrag }) {
  return (
    <Link href={brag.href} className={styles.card}>
      <span className={styles.photoWrap}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={brag.photoUrls[0]} alt="" loading="lazy" className={styles.photo} />
        {brag.photoUrls.length > 1 ? <span className={styles.count}>{brag.photoUrls.length}</span> : null}
      </span>
      <span className={styles.title}>{bragHeadline(brag.body)}</span>
      <span className={styles.meta}>
        <AuthorText nickname={brag.author} threads={brag.authorThreads} />
        {/* 좋아요는 1개 이상일 때만(0이 하트와 함께 보이면 썰렁하다) */}
        {brag.likes > 0 ? (
          <span className={styles.likes} aria-label={`좋아요 ${brag.likes}개`}>
            <HeartIcon filled />
            {brag.likes}
          </span>
        ) : null}
      </span>
    </Link>
  );
}

export function BragCardGrid({ brags, columns = 4 }: { brags: RankedBrag[]; columns?: 2 | 4 }) {
  return (
    <ul className={columns === 4 ? styles.grid : styles.grid2}>
      {brags.map((b) => (
        <li key={b.id}>
          <BragCard brag={b} />
        </li>
      ))}
    </ul>
  );
}
