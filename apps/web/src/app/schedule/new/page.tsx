import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { MemberScheduleForm } from "@/components/schedule/member-schedule-form";
import { getFandomTags, getPublicPlaces } from "@/lib/content";
import { requireMember } from "@/lib/member";
import styles from "@/app/me/page.module.css";

export const metadata: Metadata = { title: "일정 올리기", robots: { index: false, follow: false } };
export const instant = false;

export default async function NewSchedulePage() {
  const viewer = await requireMember("/schedule/new");
  const [places, fandomTags] = await Promise.all([getPublicPlaces(), getFandomTags()]);
  return (
    <PageShell>
      <div className={styles.page}>
        <h1 className={styles.title}>일정 올리기</h1>
        {viewer.profile.banned ? (
          <p className={styles.warn} role="alert">
            이용이 정지된 계정이라 일정을 올릴 수 없어요.
          </p>
        ) : (
          <MemberScheduleForm places={places} fandomTags={fandomTags} />
        )}
      </div>
    </PageShell>
  );
}
