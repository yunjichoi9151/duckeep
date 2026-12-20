import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatPeriod, thumbPathOf } from "@duckeep/shared";
import { PageShell } from "@/components/page-shell";
import { avatarUrl } from "@/lib/avatar";
import { bragPhotoUrl } from "@/lib/brag";
import { createPublicClient, mediaUrl } from "@/lib/supabase/public";
import { MyActivity, type MyBrag, type MySchedule } from "@/app/me/my-activity";
import { daysSince, ProfileCard } from "@/app/me/profile-card";
import styles from "@/app/me/page.module.css";

// 다른 회원의 프로필. 글쓴이 이름을 누르면 온다.
// 내 정보와 같은 모양(왼쪽 프로필 카드 | 오른쪽 일정·굿즈 자랑·추천템 탭)이고, 공개된 글만 보인다.
// 관심 작품과 실시간 소식·후기는 보이지 않는다(취향·동선이 한곳에 모여 드러나지 않게). 검색에는 올리지 않는다.
export const instant = false;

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

export default async function MemberPage({ params }: { params: Promise<Params> }) {
  const member = await getMember((await params).id);
  if (!member) notFound();
  const supabase = createPublicClient();
  const [{ data: rows }, { data: bragRows }, { count: noteCount }] = await Promise.all([
    supabase
      .from("schedules")
      .select("id, title, starts_on, ends_on, month_only, image_paths")
      .eq("author_id", member.id)
      .eq("status", "published")
      .is("moderated_at", null)
      .order("created_at", { ascending: false }) // 올린 일정은 최신 등록순
      .limit(100),
    supabase
      .from("brags")
      .select("id, kind, photo_paths, name_ko, price")
      .eq("author_id", member.id)
      .is("moderated_at", null)
      .order("created_at", { ascending: false })
      .limit(120),
    // 실시간 소식·후기도 올린 글로 센다(깃털을 받는 활동이 숫자에 다 보이게)
    supabase.from("schedule_notes").select("id", { count: "exact", head: true }).eq("author_id", member.id).is("moderated_at", null),
  ]);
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
    <PageShell width="wide">
      <div className={styles.layout}>
        <ProfileCard
          label={`${name} 님의 프로필`}
          nickname={member.nickname}
          threadsHandle={member.threads_handle}
          avatarUrl={avatarUrl(member.avatar_path)}
          posts={schedules.length + brags.length + picks.length + (noteCount ?? 0)}
          feathers={feathers}
          operator={operator}
          days={daysSince(member.created_at)}
        />
        <div className={styles.main}>
          <MyActivity schedules={schedules} brags={brags} picks={picks} canPost={false} owner={false} />
        </div>
      </div>
    </PageShell>
  );
}
