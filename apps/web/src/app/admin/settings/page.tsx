import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@otbon/react";
import { requireAdmin } from "@/lib/admin";
import { isCoupangApiReady } from "@/lib/coupang";
import { getProfileForEdit, listSeries } from "@/lib/admin-data";
import { CleanMedia } from "./clean-media";
import { ProfileForm } from "./profile-form";
import { SeriesForm } from "./series-form";
import styles from "../posts/[id]/page.module.css";

export const metadata: Metadata = { title: "프로필·시리즈", robots: { index: false, follow: false } };
export const instant = false;

export default async function SettingsPage() {
  await requireAdmin();
  const [profile, series] = await Promise.all([getProfileForEdit(), listSeries()]);

  return (
    <AdminShell title="프로필·시리즈" back={{ href: "/admin", label: "대시보드" }}>
      <section className={styles.section} aria-labelledby="profile-title">
        <h2 id="profile-title" className={styles.sectionTitle}>
          홈 프로필
        </h2>
        <ProfileForm profile={profile} />
      </section>
      <section className={styles.section} aria-labelledby="series-title">
        <h2 id="series-title" className={styles.sectionTitle}>
          시리즈
        </h2>
        {series.map((s) => (
          <SeriesForm key={s.id} series={s} />
        ))}
      </section>
      <section className={styles.section} aria-labelledby="coupang-title">
        <h2 id="coupang-title" className={styles.sectionTitle}>
          쿠팡 파트너스{" "}
          {isCoupangApiReady() ? <Badge tone="success">API 연결됨</Badge> : <Badge tone="neutral">API 없음</Badge>}
        </h2>
        <p className={styles.note}>
          {isCoupangApiReady()
            ? "아이템에 일반 쿠팡 주소를 넣으면 내 파트너스 링크로 바꾸고, 상품 칸의 '쿠팡에서 찾기'로 상품을 고를 수 있어요. 쿠팡 호출은 한 시간에 20번까지만 해요."
            : "파트너스 사이트의 '상품 링크 생성'에서 만든 링크(link.coupang.com/a/…)를 아이템 주소에 붙이면 돼요. 최종 승인 뒤 받은 API 키를 서버 환경변수(COUPANG_ACCESS_KEY·COUPANG_SECRET_KEY)에 넣으면 자동 변환과 상품 찾기가 켜져요."}
        </p>
      </section>
      <section className={styles.section} aria-labelledby="media-title">
        <h2 id="media-title" className={styles.sectionTitle}>
          사진 저장 공간
        </h2>
        <p className={styles.note}>
          올렸다가 저장하지 않은 사진처럼 어디에도 쓰이지 않는 사진을 지워요. 올린 지 1시간이 안 된 사진은 그대로 둬요.
        </p>
        <CleanMedia />
      </section>
    </AdminShell>
  );
}
