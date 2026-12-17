import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { MemberScheduleForm } from "@/components/schedule/member-schedule-form";
import { getFandomTags, getPublicPlaces } from "@/lib/content";
import { requireMember } from "@/lib/member";
import styles from "@/app/me/page.module.css";

export const metadata: Metadata = { title: "일정 올리기", robots: { index: false, follow: false } };
export const instant = false;

export default async function NewSchedulePage({ searchParams }: { searchParams: Promise<{ tag?: string }> }) {
  const { tag } = await searchParams;
  const viewer = await requireMember(tag ? `/schedule/new?tag=${encodeURIComponent(tag)}` : "/schedule/new");
  const [places, fandomTags] = await Promise.all([getPublicPlaces(), getFandomTags()]);
  // 홈 빈 작품 칩에서 넘어오면 그 작품 태그를 미리 골라 둔다(있는 태그일 때만)
  const initialTags = tag && fandomTags.some((t) => t.name === tag) ? [tag] : [];
  return (
    <PageShell>
      <div className={styles.formPage}>
        <h1 className={styles.title}>일정 올리기</h1>
        {viewer.profile.banned ? (
          <p className={styles.warn} role="alert">
            이용이 정지된 계정이라 일정을 올릴 수 없어요.
          </p>
        ) : (
          <MemberScheduleForm places={places} fandomTags={fandomTags} initialTags={initialTags} />
        )}
      </div>
    </PageShell>
  );
}
