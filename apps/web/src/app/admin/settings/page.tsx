import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { getProfileForEdit, listSeries } from "@/lib/admin-data";
import { getAiCredit } from "@/lib/ai-status";
import { AiCreditForm } from "./ai-credit-form";
import { CleanMedia } from "./clean-media";
import { ProfileForm } from "./profile-form";
import { SecurityForm } from "./security-form";
import { SeriesForm } from "./series-form";
import styles from "../posts/[id]/page.module.css";

export const metadata: Metadata = { title: "설정", robots: { index: false, follow: false } };
export const instant = false;

export default async function SettingsPage() {
  await requireAdmin();
  const [profile, series, ai] = await Promise.all([getProfileForEdit(), listSeries(), getAiCredit()]);
  const usd = (n: number) => `$${n.toFixed(2)}`;

  return (
    <AdminShell title="설정" back={{ href: "/admin", label: "대시보드" }}>
      <section className={styles.section} aria-labelledby="security-title" id="security">
        <h2 id="security-title" className={styles.sectionTitle}>
          로그인 보안
        </h2>
        <SecurityForm />
      </section>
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
      <section className={styles.section} aria-labelledby="ai-title" id="ai">
        <h2 id="ai-title" className={styles.sectionTitle}>
          AI 크레딧
        </h2>
        <p className={styles.note}>
          {ai.credit != null
            ? `약 ${usd(ai.remaining)} 남았어요. ${new Date(ai.at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}에 적은 ${usd(ai.credit)}에서 ${usd(ai.spent)}를 썼어요. 이번 달 ${usd(ai.monthSpent)}.`
            : `Anthropic Console 위쪽의 잔액을 적어 두면, 남은 금액을 추정해 얼마 안 남았을 때 대시보드에 알려요. 이번 달 ${usd(ai.monthSpent)}.`}{" "}
          충전하면 새 잔액을 다시 적어 주세요.
        </p>
        <AiCreditForm credit={ai.credit} />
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
