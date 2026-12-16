import type { Metadata } from "next";
import Link from "next/link";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "잠시 점검 중이에요",
  robots: { index: false, follow: false },
};

// 점검 중 화면. 머리글·바닥글 없이 이 화면만 보여 준다(점검 중에는 다른 화면으로 갈 곳이 없어서).
// 다시 여는 시각은 MAINTENANCE_UNTIL(예: "오늘 밤 11시쯤")에 적어 두면 함께 보여 준다.
export default function MaintenancePage() {
  const until = process.env.MAINTENANCE_UNTIL?.trim();
  return (
    <main className={styles.page}>
      <div className={styles.glow} aria-hidden="true" />
      <section className={styles.card} aria-labelledby="maintenance-title">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon.svg" alt="" width={64} height={64} className={styles.mark} />
        <p className={styles.brand}>Duckeep</p>
        <h1 id="maintenance-title" className={styles.title}>
          잠시 점검 중이에요
        </h1>
        <p className={styles.desc}>
          더 편하게 덕질 정보를 모아 볼 수 있도록
          <br />
          덕킵을 손보고 있어요. 조금만 기다려 주세요!
        </p>
        {until ? (
          <p className={styles.until}>
            <span className={styles.untilLabel}>다시 열리는 시간</span>
            <span className={styles.untilValue}>{until}</span>
          </p>
        ) : null}
        {/* 점검이 끝났으면 홈이 열리고, 아직이면 이 화면이 다시 나온다 */}
        <Link href="/" className={styles.retry} prefetch={false}>
          다시 열어 보기
        </Link>
      </section>
      <p className={styles.footer}>© 2026 Duckeep</p>
    </main>
  );
}
