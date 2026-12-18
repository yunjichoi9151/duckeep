import Link from "next/link";
import { Button } from "@otbon/react";
import type { RankedBrag } from "@/lib/brag";
import { HeartIcon, PlusIcon } from "@/components/icons";
import { AuthorText } from "@/components/member/author-name";
import { SectionHead } from "./section-head";
import styles from "./home.module.css";

// "지금 뜨는 굿즈 자랑" 1·2·3위. 아직 자랑이 없으면 첫 자랑을 올려 보라고 권한다(회원 기능이 켜져 있을 때만)
export function PopularBrags({ brags, canPost }: { brags: RankedBrag[]; canPost: boolean }) {
  if (!brags.length && !canPost) return null;
  return (
    <section className={styles.section} aria-labelledby="brag-title">
      <SectionHead
        id="brag-title"
        title="지금 뜨는 굿즈 자랑"
        description={brags.length ? "좋아요를 많이 받은 자랑이에요" : "덕후들이 직접 올리는 굿즈 사진이에요"}
        moreHref={brags.length ? "/goods" : undefined}
      />
      {brags.length ? (
        <ol className={styles.rank}>
          {brags.map((b, i) => (
            <li key={b.id}>
              <Link href={b.href} className={styles.rankRow}>
                <span className={styles.rankNo}>{i + 1}</span>
                <span className={styles.rankText}>
                  <span className={styles.listTitle}>{b.body.split("\n")[0] || "굿즈 자랑"}</span>
                  <span className={styles.listMeta}>
                    <AuthorText nickname={b.author} threads={b.authorThreads} />
                    {b.likes > 0 ? (
                      <span className={styles.likes} aria-label={`좋아요 ${b.likes}개`}>
                        <HeartIcon filled />
                        {b.likes}
                      </span>
                    ) : null}
                  </span>
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.photoUrls[0]} alt="" loading="lazy" className={styles.rankPhoto} />
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className={styles.emptyNote}>아직 올라온 자랑이 없어요. 첫 자랑을 올려 보세요.</p>
      )}
      {canPost ? (
        <div className={styles.cta}>
          <Button href="/goods/new" variant="secondary" isFullWidth iconStart={<PlusIcon />}>
            내 굿즈 자랑하기
          </Button>
        </div>
      ) : null}
    </section>
  );
}
