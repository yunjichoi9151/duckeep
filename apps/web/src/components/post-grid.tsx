import Link from "next/link";
import type { PostCard } from "@/lib/content";
import { keepNumbers } from "@/lib/text";
import styles from "./post-grid.module.css";

// 추천 게시물 격자(좁은 화면 2칸, 넓은 화면 4칸). 정사각형 사진 · 제목(카드 제목 15/21, 두 줄까지) · 가격(있으면). 요약은 보이지 않는다
// 게시물 번호는 화면에 보이지 않는다(주소에만 쓴다).
export function PostGrid({ posts, label }: { posts: PostCard[]; label: string }) {
  return (
    <ul className={styles.grid} aria-label={label}>
      {posts.map((p) => (
        <li key={p.href}>
          <Link href={p.href} className={styles.card}>
            <span className={styles.photoWrap}>
              {p.thumbUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.thumbUrl} alt="" loading="lazy" className={styles.photo} />
              ) : null}
            </span>
            <span className={styles.title}>{keepNumbers(p.title)}</span>
            {/* 본문 요약은 넣지 않는다(제목만으로 충분하고, 칸 높이가 들쭉날쭉해진다). 가격이 있으면 가격 */}
            {p.priceText ? <span className={styles.price}>{p.priceText}</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
