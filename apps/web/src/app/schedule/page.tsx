import type { Metadata } from "next";
import { Suspense } from "react";
import { Button, EmptyState, Skeleton } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { ScheduleBrowser } from "@/components/schedule/schedule-browser";
import { getFandomTags, getSchedules } from "@/lib/content";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import { PUSH_ENABLED } from "@/lib/push-config";
import { BellIcon } from "@/components/icons";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "덕질 일정",
  description: "생일카페·팝업·콜라보카페 같은 행사와 발매·예약 판매 일정을 한곳에서 봐요. 관심 작품을 고르면 그 일정부터 보여 줘요.",
  alternates: { canonical: "/schedule" },
};

// 일정 모아보기. 기간·지역·종류·내 최애로 거른다(오늘 날짜가 필요해서 목록은 브라우저에서 그린다).
export default function SchedulePage() {
  return (
    <PageShell width="wide">
      <div className={styles.head}>
        <h1 className={styles.title}>덕질 일정</h1>
        <p className={styles.caption}>팝업·카페·전시·공연 같은 행사와 발매·예약 판매 일정을 모았어요.</p>
        {PUSH_ENABLED ? (
          <div className={styles.notify}>
            <Button href="/notifications" variant="outline" size="sm" iconStart={<BellIcon />}>
              관심 작품 일정 알림 받기
            </Button>
          </div>
        ) : null}
      </div>
      <Suspense fallback={<Skeleton lines={4} />}>
        <ScheduleContent />
      </Suspense>
    </PageShell>
  );
}

async function ScheduleContent() {
  const [schedules, fandomTags] = await Promise.all([getSchedules(), getFandomTags()]);
  if (!schedules.length) {
    return (
      <div className={styles.empty}>
        <EmptyState title="아직 올린 일정이 없어요" description="생일카페·팝업 일정이 생기면 여기에 모여요." />
      </div>
    );
  }
  return (
    <>
      <ScheduleBrowser schedules={schedules} fandomTags={fandomTags} />
      {MEMBERS_ENABLED ? (
        <div className={styles.suggest}>
          <div>
            <b>빠진 일정이 있나요?</b>
            <p>생일카페·팝업·발매일을 알려 주세요</p>
          </div>
          <Button href="/schedule/new" size="sm">
            일정 올리기
          </Button>
        </div>
      ) : null}
    </>
  );
}
