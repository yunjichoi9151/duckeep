import type { Metadata } from "next";
import { Suspense } from "react";
import { Button, EmptyState, Skeleton } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { BragBrowser } from "@/components/brag/brag-browser";
import { PlusIcon } from "@/components/icons";
import { getBragsWithLikes } from "@/lib/brag";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import styles from "@/app/schedule/page.module.css";

export const metadata: Metadata = {
  title: "굿즈 자랑",
  description: "덕후들이 직접 찍어 올린 굿즈·장식장·덕질템 자랑 모음.",
  alternates: { canonical: "/goods" },
};

// 굿즈 자랑 목록: 제목 · (최애 칩 · 인기/최신) · 사진 격자(좁은 화면 2칸, 넓은 화면 4칸)
export default function BragListPage() {
  return (
    <PageShell width="wide">
      <div className={styles.headRow}>
        <div className={styles.head}>
          <h1 className={styles.title}>굿즈 자랑</h1>
          <p className={styles.caption}>덕후들이 직접 올린 굿즈 사진이에요.</p>
        </div>
        {MEMBERS_ENABLED ? (
          <Button href="/goods/new" variant="secondary" size="sm" iconStart={<PlusIcon />}>
            내 굿즈 자랑하기
          </Button>
        ) : null}
      </div>
      <Suspense fallback={<Skeleton lines={4} />}>
        <BragList />
      </Suspense>
    </PageShell>
  );
}

async function BragList() {
  const brags = await getBragsWithLikes(1000);
  if (!brags.length) {
    return (
      <div className={styles.empty}>
        <EmptyState title="아직 자랑글이 없어요" description="회원이 굿즈 사진을 올리면 여기에 모여요." />
      </div>
    );
  }
  return <BragBrowser brags={brags} />;
}
