import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { FormPageHead } from "@/components/form/form-section";
import { BragForm } from "@/components/brag/brag-form";
import { getFandomTags } from "@/lib/content";
import { requireMember } from "@/lib/member";
import styles from "@/app/me/page.module.css";

export const metadata: Metadata = { title: "굿즈 자랑하기", robots: { index: false, follow: false } };
export const instant = false;

export default async function NewBragPage() {
  const viewer = await requireMember("/goods/new");
  const fandomTags = await getFandomTags();
  return (
    <PageShell>
      <div className={styles.formPage}>
        <FormPageHead title="굿즈 자랑하기" description="모은 굿즈, 꾸민 장식장을 덕후들에게 보여 주세요." />
        {viewer.profile.banned ? (
          <p className={styles.warn} role="alert">
            이용이 정지된 계정이라 글을 올릴 수 없어요.
          </p>
        ) : (
          <BragForm fandomTags={fandomTags} ownerId={viewer.id} />
        )}
      </div>
    </PageShell>
  );
}
