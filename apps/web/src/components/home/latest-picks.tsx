import Link from "next/link";
import type { PostCard } from "@/lib/content";
import { keepNumbers } from "@/lib/text";
import { SectionHead } from "./section-head";
import styles from "./home.module.css";

// "덕킵이 고른 추천": 최근 게시물(덕질템·굿즈·정보·장소) 몇 개를 사진 + 글로
export function LatestPicks({ posts, moreHref }: { posts: PostCard[]; moreHref: string }) {
  if (!posts.length) return null;
  return (
    <section className={styles.section} aria-labelledby="pick-title">
      <SectionHead id="pick-title" title="덕킵이 고른 추천" moreHref={moreHref} />
      <ul className={styles.pickList}>
        {posts.map((p) => (
          <li key={p.id}>
            <Link href={p.href} className={styles.pickRow}>
              {p.thumbUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.thumbUrl} alt="" loading="lazy" className={styles.pickPhoto} />
              ) : (
                <span className={styles.pickPhoto} aria-hidden="true" />
              )}
              <span className={styles.rankText}>
                <span className={styles.pickLabel}>{[p.seriesName, p.label].filter(Boolean).join(" · ")}</span>
                <span className={styles.listTitle}>{keepNumbers(p.title)}</span>
                {p.summary ? <span className={styles.listMetaClamp}>{p.summary}</span> : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
