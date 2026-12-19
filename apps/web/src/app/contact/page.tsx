import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { getViewer } from "@/lib/member";
import { ContactForm } from "./contact-form";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "문의하기", robots: { index: false, follow: true } };

type SearchParams = Promise<{ page?: string; kind?: string }>;

// 고객센터. 운영자 연락처를 드러내지 않고 사이트 안에서 문의를 받는다.
export default function ContactPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <PageShell>
      <header className={styles.header}>
        <h1 className={styles.title}>문의하기</h1>
        <p className={styles.desc}>틀린 정보, 사이트 오류, 내려야 할 글·사진, 소개해 줬으면 하는 덕질템이 있으면 알려 주세요.</p>
      </header>
      <div className={styles.card}>
        <Suspense fallback={<Skeleton lines={4} />}>
          <FormWithParams searchParams={searchParams} />
        </Suspense>
      </div>
    </PageShell>
  );
}

async function FormWithParams({ searchParams }: { searchParams: SearchParams }) {
  const { page, kind } = await searchParams;
  const pagePath = typeof page === "string" && page.startsWith("/") && !page.startsWith("//") ? page.slice(0, 200) : null;
  const safeKind = ["fix", "bug", "remove", "suggest", "other"].includes(kind ?? "") ? (kind as string) : pagePath ? "fix" : "other";
  // 로그인한 회원은 오류 문의에 사진(스크린샷)을 붙일 수 있다
  const viewer = await getViewer();
  const ownerId = viewer?.profile && !viewer.profile.banned ? viewer.id : null;
  return <ContactForm pagePath={pagePath} kind={safeKind} ownerId={ownerId} />;
}
