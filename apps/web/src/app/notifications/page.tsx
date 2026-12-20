import type { Metadata } from "next";
import { Suspense } from "react";
import { IconButton } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { SettingsIcon } from "@/components/icons";
import { getFandomTags } from "@/lib/content";
import { getViewer } from "@/lib/member";
import { createClient } from "@/lib/supabase/server";
import { asNoteKind, readLines } from "@/lib/notification-lines";
import { Inbox } from "./inbox";
import { NotificationSetup } from "./notification-setup";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "알림", robots: { index: false, follow: false } };

// 알림함: 받은 알림(아침 브리핑·10분 전·새 일정)을 최신순으로, 종류별 탭으로 나눠 본다. 오른쪽 위 톱니는 알림 설정(로그인했을 때만).
// 로그인 전이면 알림 설정 화면과 같은 "로그인하면 알림을 켤 수 있어요" 안내를 보여 준다.
export default function NotificationsPage() {
  return (
    <PageShell>
      <div className={styles.page}>
        <Suspense
          fallback={
            <>
              <Head loggedIn={false} />
              <div className={styles.placeholder} aria-hidden="true" />
            </>
          }
        >
          <Body />
        </Suspense>
      </div>
    </PageShell>
  );
}

/** 제목 줄. 알림 설정 톱니는 로그인했을 때만(로그인 전에는 설정할 것이 없다) */
function Head({ loggedIn }: { loggedIn: boolean }) {
  return (
    <div className={styles.headRow}>
      <h1 className={styles.title}>알림</h1>
      {loggedIn ? <IconButton href="/notifications/settings" icon={<SettingsIcon />} accessibilityLabel="알림 설정" variant="ghost" /> : null}
    </div>
  );
}

async function Body() {
  const viewer = await getViewer();
  if (!viewer?.profile)
    return (
      <>
        <Head loggedIn={false} />
        <NotificationSetup loggedIn={false} fandomTags={await getFandomTags()} />
      </>
    );
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("id, title, body, url, created_at, read_at, kind, lines")
    .order("created_at", { ascending: false })
    .limit(60);
  const items = (data ?? []).map((n) => ({ ...n, kind: asNoteKind(n.kind), lines: readLines(n.lines) }));
  // 알림에 나온 일정이 지금도 공개돼 있는지(지워지거나 숨겨지면 "내려간 일정"), 제목이 바뀌었으면 지금 제목으로
  const ids = [...new Set(items.flatMap((n) => n.lines.map((l) => l.id)))];
  const { data: alive } = ids.length
    ? await supabase.from("schedules").select("id, title").in("id", ids).eq("status", "published")
    : { data: [] };
  const titles = Object.fromEntries((alive ?? []).map((r) => [r.id, r.title]));
  return (
    <>
      <Head loggedIn />
      <Inbox items={items} titles={titles} />
    </>
  );
}
