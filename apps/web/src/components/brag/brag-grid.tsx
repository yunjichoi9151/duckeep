import Link from "next/link";
import type { BragCard } from "@/lib/brag";
import styles from "./brag.module.css";

// 자랑글 사진 격자(첫 사진만). 홈·자랑 목록·최애 페이지에서 쓴다
export function BragGrid({ brags }: { brags: BragCard[] }) {
  return (
    <ul className={styles.grid}>
      {brags.map((b) => (
        <li key={b.id}>
          <Link href={b.href} className={styles.tile} aria-label={b.body ? b.body.slice(0, 40) : `${b.author ?? "회원"} 님의 자랑`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.photoUrls[0]} alt="" loading="lazy" className={styles.photo} />
            {b.photoUrls.length > 1 ? <span className={styles.count}>{b.photoUrls.length}</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
