import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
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
