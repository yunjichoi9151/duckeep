import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { safeNextPath } from "@duckeep/shared";
import { PageShell } from "@/components/page-shell";
import { getViewer } from "@/lib/member";
import { WelcomeForm } from "./welcome-form";
import styles from "../login/page.module.css";

export const metadata: Metadata = { title: "가입 마무리", robots: { index: false, follow: false } };
export const instant = false;

// 처음 로그인한 사람이 활동명을 정하고, 만 14세 이상인지·약관 동의를 확인하는 곳
export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNextPath((await searchParams).next, "/me");
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (viewer.profile) redirect(next);

  return (
    <PageShell>
      <div className={styles.wrap}>
        <h1 className={styles.title}>활동명을 정해 주세요</h1>
        <p className={styles.help}>
          사이트에는 활동명만 보여요. 카카오·스레드의 이름이나 사진은 가져오지 않아요.
        </p>
        <WelcomeForm next={next} />
      </div>
    </PageShell>
  );
}
