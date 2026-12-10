"use client";

// 카드뉴스 넘겨 보기. 옆으로 밀면 한 장씩 넘어가고, 오른쪽 위에 몇 번째 장인지 보인다.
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
    <section className={styles.gallery} aria-roledescription="카드뉴스" aria-label={`${title} 카드뉴스 ${urls.length}장`}>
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
      <span className={styles.counter} aria-live="polite">
        {index + 1} / {urls.length}
      </span>
      {/* 마우스가 있는 화면에서만 보이는 화살표(폰은 손가락으로 민다) */}
      {index > 0 ? (
        <span className={`${styles.nav} ${styles.prev}`}>
          <IconButton icon={<ChevronLeftIcon />} accessibilityLabel="이전 장" variant="neutral" onPress={() => go(index - 1)} />
        </span>
      ) : null}
      {index < urls.length - 1 ? (
        <span className={`${styles.nav} ${styles.next}`}>
          <IconButton icon={<ChevronRightIcon />} accessibilityLabel="다음 장" variant="neutral" onPress={() => go(index + 1)} />
        </span>
      ) : null}
    </section>
  );
}
