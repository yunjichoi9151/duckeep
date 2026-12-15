import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState, Skeleton, TextButton } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { ScheduleBrowser } from "@/components/schedule/schedule-browser";
import { getSchedules } from "@/lib/content";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "덕질 일정",
  description: "생일카페·팝업·콜라보카페 같은 행사와 발매·예약 판매 일정을 한곳에서 봐요. 최애를 즐겨찾기하면 그 일정부터 보여 줘요.",
  alternates: { canonical: "/schedule" },
};

// 일정 모아보기. 기간·지역·종류·내 최애로 거른다(오늘 날짜가 필요해서 목록은 브라우저에서 그린다).
export default function SchedulePage() {
  return (
    <PageShell>
      <div className={styles.head}>
        <h1 className={styles.title}>덕질 일정</h1>
        <p className={styles.caption}>행사(생일카페·팝업·콜라보카페·전시·공연)와 발매·예약 판매. 이번 주는 월요일부터 일요일까지예요.</p>
        {MEMBERS_ENABLED ? (
          <TextButton href="/schedule/new" size="sm">
            내가 아는 일정 올리기
          </TextButton>
        ) : null}
      </div>
      <Suspense fallback={<Skeleton lines={4} />}>
        <ScheduleContent />
      </Suspense>
    </PageShell>
  );
}

async function ScheduleContent() {
  const schedules = await getSchedules();
  if (!schedules.length) {
    return (
      <div className={styles.empty}>
        <EmptyState title="아직 올린 일정이 없어요" description="생일카페·팝업 일정이 생기면 여기에 모여요." />
      </div>
    );
  }
  return <ScheduleBrowser schedules={schedules} />;
}
