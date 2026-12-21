import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Skeleton } from "@otbon/react";
import { formatPeriod, thumbPathOf } from "@duckeep/shared";
import { PageShell } from "@/components/page-shell";
import { avatarUrl } from "@/lib/avatar";
import { bragPhotoUrl } from "@/lib/brag";
import { reportedScheduleIds } from "@/lib/schedule-reporter";
import { createPublicClient, mediaUrl } from "@/lib/supabase/public";
import { MyActivity, type MyBrag, type MySchedule } from "@/app/me/my-activity";
import { daysSince, ProfileCard } from "@/app/me/profile-card";
import styles from "@/app/me/page.module.css";

// 다른 회원의 프로필. 글쓴이 이름을 누르면 온다.
// 내 정보와 같은 모양(왼쪽 프로필 카드 | 오른쪽 일정·굿즈 자랑·추천템 탭)이고, 공개된 글만 보인다.
// 관심 작품과 실시간 소식·후기는 보이지 않는다(취향·동선이 한곳에 모여 드러나지 않게). 검색에는 올리지 않는다.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Params = { id: string };

async function getMember(id: string) {
  if (!UUID.test(id)) return null;
  const { data } = await createPublicClient().from("profiles").select("id, nickname, threads_handle, avatar_path, created_at").eq("id", id).maybeSingle();
  return data;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const m = await getMember((await params).id);
  const name = m ? (m.threads_handle ?? m.nickname) : "회원";
  return { title: `${name} 님의 프로필`, robots: { index: false, follow: false } };
}

// 화면 틀은 바로 보여 주고(누르자마자 이동), 내용은 받아 오는 대로 채운다
export default function MemberPage({ params }: { params: Promise<Params> }) {
  return (
    <PageShell width="wide">
      <Suspense fallback={<Skeleton lines={6} />}>
        <MemberContent params={params} />
      </Suspense>
    </PageShell>
  );
}

async function MemberContent({ params }: { params: Promise<Params> }) {
  // 가입 날수(오늘 기준)를 그리므로 미리 그려 두지 않고 요청 때 그린다
  await connection();
  const member = await getMember((await params).id);
  if (!member) notFound();
  const supabase = createPublicClient();
  const [{ data: rows }, { data: bragRows }] = await Promise.all([
    supabase
      .from("schedules")
      .select("id, title, starts_on, ends_on, month_only, image_paths")
      .eq("author_id", member.id)
      .eq("status", "published")
      .is("moderated_at", null)
      .order("created_at", { ascending: false }) // 올린 일정은 최신 등록순
      .limit(1000), // 올린 만큼 다 보여 준다(한 번에 받을 수 있는 최대)
    supabase
      .from("brags")
      .select("id, kind, photo_paths, name_ko, price")
      .eq("author_id", member.id)
      .is("moderated_at", null)
      .order("created_at", { ascending: false })
      .limit(1000),
  ]);
  // 이 회원이 스레드로 제보해 운영자가 올린 일정(스레드 인증한 회원만)
  const reportedIds = member.threads_handle ? await reportedScheduleIds(member.threads_handle) : [];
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
  const { data: counts } = await supabase.rpc("member_feather_counts", { p_users: [member.id] });
  const feathers = counts?.[0]?.feathers ?? 0;
  const operator = counts?.[0]?.operator ?? false;

  const schedules: MySchedule[] = (rows ?? []).map((s) => ({
    id: s.id,
    href: `/schedule/${s.id}`,
    title: s.title,
    period: formatPeriod(s.starts_on, s.ends_on, s.month_only),
    thumbUrl: s.image_paths?.[0] ? (mediaUrl(thumbPathOf(s.image_paths[0])) ?? mediaUrl(s.image_paths[0])) : null,
    state: null,
  }));
  const reported: MySchedule[] = (reportedRows ?? []).map((s) => ({
    id: s.id,
    href: `/schedule/${s.id}`,
    title: s.title,
    period: formatPeriod(s.starts_on, s.ends_on, s.month_only),
    thumbUrl: s.image_paths?.[0] ? (mediaUrl(thumbPathOf(s.image_paths[0])) ?? mediaUrl(s.image_paths[0])) : null,
    state: null,
  }));
  const toBrag = (b: NonNullable<typeof bragRows>[number]): MyBrag => ({
    id: b.id,
    href: b.kind === "pick" ? `/recommend/${b.id}` : `/goods/${b.id}`,
    photoUrl: bragPhotoUrl(b.photo_paths[0]),
    name: b.name_ko,
    priceText: b.price != null ? `${b.price.toLocaleString("ko-KR")}원` : null,
    hidden: false,
  });
  const brags = (bragRows ?? []).filter((b) => b.kind !== "pick").map(toBrag);
  const picks = (bragRows ?? []).filter((b) => b.kind === "pick").map(toBrag);
  const name = member.threads_handle ?? member.nickname;

  return (
      <div className={styles.layout}>
        <ProfileCard
          label={`${name} 님의 프로필`}
          nickname={member.nickname}
          threadsHandle={member.threads_handle}
          avatarUrl={avatarUrl(member.avatar_path)}
          posts={schedules.length + brags.length + picks.length}
          feathers={feathers}
          // 다른 회원에게는 실시간 소식·후기를 세거나 모아 보여 주지 않는다(언제 어디 있었는지 동선이 드러날 수 있어서). 깃털 합계에는 들어간다
          operator={operator}
          days={daysSince(member.created_at)}
        />
        <div className={styles.main}>
          <MyActivity schedules={schedules} reported={reported} brags={brags} picks={picks} canPost={false} owner={false} />
        </div>
      </div>
  );
}
