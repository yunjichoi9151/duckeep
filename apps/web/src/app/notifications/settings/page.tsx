import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { getFandomTags } from "@/lib/content";
import { getViewer } from "@/lib/member";
import { PUSH_ENABLED } from "@/lib/push-config";
import { NotificationSetup } from "../notification-setup";
import styles from "../page.module.css";

export const metadata: Metadata = { title: "알림 설정", robots: { index: false, follow: false } };

// 알림 설정: 이 기기에서 알림 켜기·받을 알림 종류. 접속한 환경(앱 안 브라우저·아이폰·안드로이드·PC)에 따라 안내가 달라진다.
// 알림함(/notifications) 오른쪽 위 톱니로 들어온다.
export default function NotificationSettingsPage() {
  return (
    <PageShell>
      <div className={styles.page}>
        <h1 className={styles.title}>알림 설정</h1>
        {PUSH_ENABLED ? (
          <Suspense fallback={<div className={styles.placeholder} aria-hidden="true" />}>
            <Body />
          </Suspense>
        ) : (
          <EmptyState title="알림은 준비 중이에요" description="곧 관심 작품의 새 일정과 저장한 일정을 알림으로 알려 드릴게요." />
        )}
      </div>
    </PageShell>
  );
}

async function Body() {
  const [viewer, fandomTags] = await Promise.all([getViewer(), getFandomTags()]);
  return <NotificationSetup loggedIn={!!viewer?.profile} fandomTags={fandomTags} />;
}
