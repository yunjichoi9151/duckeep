"use client";

// 게시물 이미지 넘겨 보기. 옆으로 밀면 한 장씩 넘어가고, 사진 아래 점으로 몇 번째 장인지 보인다.
import { useRef, useState } from "react";
import { IconButton } from "@otbon/react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import styles from "./card-gallery.module.css";

export function CardGallery({ urls, title }: { urls: string[]; title: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const go = (next: number) => {
    const track = trackRef.current;
    if (!track) return;
    const i = Math.max(0, Math.min(urls.length - 1, next));
    track.scrollTo({ left: i * track.clientWidth, behavior: "smooth" });
  };

  return (
    <section className={styles.gallery} aria-roledescription="이미지 넘겨 보기" aria-label={`${title} 이미지 ${urls.length}장`}>
      <div
        ref={trackRef}
        className={styles.track}
        tabIndex={0}
        onScroll={(e) => {
          const t = e.currentTarget;
          setIndex(Math.round(t.scrollLeft / Math.max(t.clientWidth, 1)));
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(index + 1);
          if (e.key === "ArrowLeft") go(index - 1);
        }}
      >
        {urls.map((url, i) => (
          <figure key={url} className={styles.slide} aria-label={`${i + 1}번째 장`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className={styles.image} loading={i === 0 ? "eager" : "lazy"} decoding="async" />
          </figure>
        ))}
      </div>
      {/* 마우스가 있는 화면에서만 보이는 화살표(폰은 손가락으로 민다) */}
      {index > 0 ? (
        <span className={`${styles.nav} ${styles.prev}`}>
          <IconButton icon={<ChevronLeftIcon />} accessibilityLabel="이전 장" variant="outline" size="sm" onPress={() => go(index - 1)} />
        </span>
      ) : null}
      {index < urls.length - 1 ? (
        <span className={`${styles.nav} ${styles.next}`}>
          <IconButton icon={<ChevronRightIcon />} accessibilityLabel="다음 장" variant="outline" size="sm" onPress={() => go(index + 1)} />
        </span>
      ) : null}
      {/* 몇 번째 장인지. 카드 그림 위에 겹치지 않게 사진 아래에 점으로 둔다 */}
      <div className={styles.dots} aria-hidden="true">
        {urls.map((url, i) => (
          <span key={url} className={i === index ? `${styles.dot} ${styles.dotActive}` : styles.dot} />
        ))}
      </div>
      <span className={styles.srOnly} aria-live="polite">
        {urls.length}장 중 {index + 1}번째
      </span>
    </section>
  );
}
