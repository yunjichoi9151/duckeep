import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState, Skeleton, TextButton } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { BragGrid } from "@/components/brag/brag-grid";
import { getBrags } from "@/lib/brag";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import styles from "@/app/schedule/page.module.css";

export const metadata: Metadata = {
  title: "굿즈 자랑",
  description: "덕후들이 직접 찍어 올린 굿즈·장식장·덕질템 자랑 모음.",
  alternates: { canonical: "/brag" },
};

export default function BragListPage() {
  return (
    <PageShell>
      <div className={styles.head}>
        <h1 className={styles.title}>굿즈 자랑</h1>
        <p className={styles.caption}>덕후들이 직접 찍어 올린 굿즈·장식장 사진이에요.</p>
        {MEMBERS_ENABLED ? (
          <TextButton href="/brag/new" size="sm">
            내 굿즈 자랑하기
          </TextButton>
        ) : null}
      </div>
      <Suspense fallback={<Skeleton lines={4} />}>
        <BragList />
      </Suspense>
    </PageShell>
  );
}

async function BragList() {
  const brags = await getBrags(90);
  if (!brags.length) {
    return (
      <div className={styles.empty}>
        <EmptyState title="아직 자랑글이 없어요" description="회원이 굿즈 사진을 올리면 여기에 모여요." />
      </div>
    );
  }
  return <BragGrid brags={brags} />;
}
