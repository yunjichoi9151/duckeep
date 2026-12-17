import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { BragForm } from "@/components/brag/brag-form";
import { getFandomTags } from "@/lib/content";
import { requireMember } from "@/lib/member";
import styles from "@/app/me/page.module.css";

export const metadata: Metadata = { title: "굿즈 자랑하기", robots: { index: false, follow: false } };
export const instant = false;

export default async function NewBragPage() {
  const viewer = await requireMember("/brag/new");
  const fandomTags = await getFandomTags();
  return (
    <PageShell>
      <div className={styles.formPage}>
        <h1 className={styles.title}>굿즈 자랑하기</h1>
        {viewer.profile.banned ? (
          <p className={styles.warn} role="alert">
            이용이 정지된 계정이라 글을 올릴 수 없어요.
          </p>
        ) : (
          <BragForm fandomTags={fandomTags} />
        )}
      </div>
    </PageShell>
  );
}
