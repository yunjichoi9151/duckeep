import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { BragForm } from "@/components/brag/brag-form";
import { getFandomTags } from "@/lib/content";
import { requireMember } from "@/lib/member";
import styles from "@/app/me/page.module.css";

export const metadata: Metadata = { title: "추천템 올리기", robots: { index: false, follow: false } };
export const instant = false;

// 회원 추천템 올리기: 직접 써 본 진열·수납·꾸미기·외출템
export default async function NewPickPage() {
  const viewer = await requireMember("/recommend/new");
  const fandomTags = await getFandomTags();
  return (
    <PageShell>
      <div className={styles.formPage}>
        <h1 className={styles.title}>추천템 올리기</h1>
        {viewer.profile.banned ? (
          <p className={styles.warn} role="alert">
            이용이 정지된 계정이라 글을 올릴 수 없어요.
          </p>
        ) : (
          <BragForm fandomTags={fandomTags} kind="pick" />
        )}
      </div>
    </PageShell>
  );
}
