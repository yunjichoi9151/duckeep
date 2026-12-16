import Link from "next/link";
import { ChevronRightIcon } from "@/components/icons";
import styles from "./home.module.css";

// 섹션 제목(20px) + 한 줄 설명 + 오른쪽 "전체 >"
export function SectionHead({ id, title, description, moreHref, moreLabel = "전체" }: { id: string; title: string; description?: string; moreHref?: string; moreLabel?: string }) {
  return (
    <div className={styles.head}>
      <div>
        <h2 id={id} className={styles.title}>
          {title}
        </h2>
        {description ? <p className={styles.description}>{description}</p> : null}
      </div>
      {moreHref ? (
        <Link href={moreHref} className={styles.more}>
          {moreLabel}
          <ChevronRightIcon />
        </Link>
      ) : null}
    </div>
  );
}
