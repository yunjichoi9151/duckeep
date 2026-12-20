import type { Metadata } from "next";
import { reviewLabel } from "@/components/schedule/review-label";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Skeleton } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { ReviewBoard } from "@/components/schedule/review-board";
import { getSchedule } from "@/lib/content";
import { keepNumbers } from "@/lib/text";
import styles from "@/components/schedule/schedule-notes.module.css";

type Params = { id: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const s = await getSchedule(Number((await params).id));
  if (!s) return {};
  return { title: `${s.title} ${reviewLabel(s.kind)}`, alternates: { canonical: `${s.href}/reviews` } };
}

// 일정 하나의 후기 전체(행사 다녀온 후기 · 판매 구매 후기 · 애니 관람 후기). 일정 화면의 "후기 n개 모두 보기"에서 온다. 링크로 나눌 수 있다.
export default function ScheduleReviewsPage({ params }: { params: Promise<Params> }) {
  return (
    <PageShell width="wide">
      <Suspense fallback={<Skeleton lines={5} />}>
        <Reviews params={params} />
      </Suspense>
    </PageShell>
  );
}

async function Reviews({ params }: { params: Promise<Params> }) {
  const s = await getSchedule(Number((await params).id));
  if (!s) notFound();
  return (
    <>
      <header className={styles.boardHead}>
        <h1 className={styles.boardTitle}>{reviewLabel(s.kind)}</h1>
        {/* 어느 일정의 후기인지: 일정 이름을 누르면 일정 화면으로 */}
        <Link href={s.href} className={styles.boardSchedule}>
          {keepNumbers(s.title)}
        </Link>
      </header>
      <ReviewBoard scheduleId={s.id} title={reviewLabel(s.kind)} />
    </>
  );
}
