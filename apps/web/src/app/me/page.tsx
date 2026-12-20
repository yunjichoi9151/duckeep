import type { Metadata } from "next";
import { reportedScheduleIds } from "@/lib/schedule-reporter";
import { IconButton } from "@otbon/react";
import { formatPeriod, seoulYear, thumbPathOf } from "@duckeep/shared";
import { PageShell } from "@/components/page-shell";
import { SettingsIcon } from "@/components/icons";
import { bragPhotoUrl } from "@/lib/brag";
import { getFandomTags } from "@/lib/content";
import { requireMember } from "@/lib/member";
import { MyWorks } from "@/components/member/my-works";
import { mediaUrl } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { MyActivity, type MyBrag, type MyNote, type MySchedule } from "./my-activity";
import { daysSince, ProfileCard } from "./profile-card";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "내 정보", robots: { index: false, follow: false } };
export const instant = false;

// 내 정보. 넓은 화면: 왼쪽 프로필 카드(이름·숫자·관심 작품·바로 가기) | 오른쪽 내가 올린 것(일정·굿즈 자랑·추천템 탭).
// 좁은 화면은 카드 → 탭 순서로 쌓는다. 활동명·스레드 인증·알림·로그아웃·탈퇴는 카드 오른쪽 위 톱니(계정 설정)로 간다.
export default async function MePage() {
  const [viewer, fandomTags] = await Promise.all([requireMember("/me"), getFandomTags()]);
  const supabase = await createClient();
  const [{ data: mine }, { data: myBrags }, { data: myNotes, count: noteCount }] = await Promise.all([
    supabase
      .from("schedules")
      .select("id, title, starts_on, ends_on, month_only, status, moderated_at, image_paths")
      .eq("author_id", viewer.id)
      .order("created_at", { ascending: false }) // 올린 일정은 최신 등록순
      .limit(100),
    supabase
      .from("brags")
      .select("id, kind, photo_paths, name_ko, price, moderated_at")
      .eq("author_id", viewer.id)
      .order("created_at", { ascending: false })
      .limit(120),
    // 내가 쓴 실시간 소식·후기(내 정보에서만 모아 본다. 올린 글 수에도 센다)
    supabase
      .from("schedule_notes")
      .select("id, kind, body, created_at, moderated_at, photo_paths, schedule_id, schedules(title, image_paths)", { count: "exact" })
      .eq("author_id", viewer.id)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  // 내 스레드 아이디로 제보해 운영자가 올려 준 일정(인증한 회원만). 수정·삭제는 못 하고 모아 보기만 한다.
  // 누가 제보했는지는 공개하지 않으므로 다른 사람이 보는 프로필에는 보이지 않는다
  const reportedIds = viewer.profile.threadsHandle ? await reportedScheduleIds(viewer.profile.threadsHandle) : [];
  const { data: reportedRows } = reportedIds.length
    ? await supabase
        .from("schedules")
        .select("id, title, starts_on, ends_on, month_only, image_paths")
        .in("id", reportedIds)
        .eq("status", "published")
        .is("moderated_at", null)
        .order("starts_on", { ascending: false })
    : { data: [] };
  // 깃털: 내 글에 다른 회원이 보낸 저장·좋아요(가려진 글·운영자 계정은 0)
  const { data: counts } = await supabase.rpc("member_feather_counts", { p_users: [viewer.id] });
  const feathers = counts?.[0]?.feathers ?? 0;
  const operator = counts?.[0]?.operator ?? false;

  const schedules: MySchedule[] = (mine ?? []).map((s) => ({
    id: s.id,
    href: s.status === "published" ? `/schedule/${s.id}` : `/schedule/${s.id}/edit`,
    title: s.title,
    period: formatPeriod(s.starts_on, s.ends_on, s.month_only, seoulYear()),
    thumbUrl: s.image_paths?.[0] ? (mediaUrl(thumbPathOf(s.image_paths[0])) ?? mediaUrl(s.image_paths[0])) : null,
    state: s.moderated_at ? "hidden" : s.status !== "published" ? "private" : null,
  }));
  const reported: MySchedule[] = (reportedRows ?? []).map((s) => ({
    id: s.id,
    href: `/schedule/${s.id}`,
    title: s.title,
    period: formatPeriod(s.starts_on, s.ends_on, s.month_only, seoulYear()),
    thumbUrl: s.image_paths?.[0] ? (mediaUrl(thumbPathOf(s.image_paths[0])) ?? mediaUrl(s.image_paths[0])) : null,
    state: null,
  }));
  const toBrag = (b: NonNullable<typeof myBrags>[number]): MyBrag => ({
    id: b.id,
    href: b.kind === "pick" ? `/recommend/${b.id}` : `/goods/${b.id}`,
    photoUrl: bragPhotoUrl(b.photo_paths[0]),
    name: b.name_ko,
    priceText: b.price != null ? `${b.price.toLocaleString("ko-KR")}원` : null,
    hidden: !!b.moderated_at,
  });
  const brags = (myBrags ?? []).filter((b) => b.kind !== "pick").map(toBrag);
  const picks = (myBrags ?? []).filter((b) => b.kind === "pick").map(toBrag);
  const notes: MyNote[] = (myNotes ?? []).map((n) => ({
    id: n.id,
    href: `/schedule/${n.schedule_id}`,
    kind: n.kind === "review" ? "review" : "live",
    body: n.body,
    scheduleId: n.schedule_id,
    scheduleTitle: n.schedules?.title ?? null,
    scheduleThumb: n.schedules?.image_paths?.[0] ? (mediaUrl(thumbPathOf(n.schedules.image_paths[0])) ?? mediaUrl(n.schedules.image_paths[0])) : null,
    photoUrl: n.photo_paths[0] ? bragPhotoUrl(n.photo_paths[0]) : null,
    photoCount: n.photo_paths.length,
    time: new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Seoul" }).format(new Date(n.created_at)),
    date: new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", timeZone: "Asia/Seoul" }).format(new Date(n.created_at)),
    hidden: !!n.moderated_at,
  }));
  const days = daysSince(viewer.profile.createdAt);
  const { nickname, threadsHandle, banned } = viewer.profile;

  return (
    <PageShell width="wide">
      <div className={styles.layout}>
        <ProfileCard
          label="내 프로필"
          nickname={nickname}
          threadsHandle={threadsHandle}
          avatarUrl={viewer.profile.avatarUrl}
          posts={schedules.length + brags.length + picks.length + (noteCount ?? notes.length)}
          feathers={feathers}
          operator={operator}
          days={days}
          corner={<IconButton href="/me/settings" icon={<SettingsIcon />} accessibilityLabel="계정 설정" variant="ghost" />}
        >
          <MyWorks tags={fandomTags} compact />
        </ProfileCard>

        <div className={styles.main}>
          {banned ? (
            <p className={styles.warn} role="alert">
              이용이 정지된 계정이에요. 글 올리기·좋아요·신고를 쓸 수 없어요. 문의하기로 알려 주세요.
            </p>
          ) : null}
          <MyActivity schedules={schedules} reported={reported} brags={brags} picks={picks} notes={notes} noteCount={noteCount ?? notes.length} canPost={!banned} />
        </div>
      </div>
    </PageShell>
  );
}
