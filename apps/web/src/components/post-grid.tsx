import Link from "next/link";
import type { PostCard } from "@/lib/content";
import { keepNumbers } from "@/lib/text";
import styles from "./post-grid.module.css";

// 추천 게시물 격자(좁은 화면 2칸, 넓은 화면 4칸). 정사각형 사진 · 제목(카드 제목 15/21, 두 줄까지) · 가격(있으면)
// 게시물 번호는 화면에 보이지 않는다(주소에만 쓴다).
export function PostGrid({ posts, label }: { posts: PostCard[]; label: string }) {
  return (
    <ul className={styles.grid} aria-label={label}>
      {posts.map((p) => (
        <li key={p.id}>
          <Link href={p.href} className={styles.card}>
            <span className={styles.photoWrap}>
              {p.thumbUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.thumbUrl} alt="" loading="lazy" className={styles.photo} />
              ) : null}
            </span>
            <span className={styles.title}>{keepNumbers(p.title)}</span>
            {p.priceText ? <span className={styles.price}>{p.priceText}</span> : p.summary ? <span className={styles.meta}>{p.summary}</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
