import type { Metadata } from "next";
import Link from "next/link";
import { Avatar, Button } from "@otbon/react";
import { formatPeriod, thumbPathOf } from "@duckeep/shared";
import { PageShell } from "@/components/page-shell";
import { ChevronRightIcon, VerifiedIcon } from "@/components/icons";
import { bragPhotoUrl } from "@/lib/brag";
import { getFandomTags } from "@/lib/content";
import { requireMember } from "@/lib/member";
import { MyWorks } from "@/components/member/my-works";
import { PUSH_ENABLED } from "@/lib/push-config";
import { mediaUrl } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { threadsProfileUrl } from "@/lib/threads";
import { MyActivity, type MyBrag, type MySchedule } from "./my-activity";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "내 정보", robots: { index: false, follow: false } };
export const instant = false;

// 내 정보. 넓은 화면: 왼쪽 프로필 카드(이름·숫자·관심 작품·바로 가기) | 오른쪽 내가 올린 것(일정·굿즈 자랑·추천템 탭).
// 좁은 화면은 카드 → 탭 순서로 쌓는다. 활동명·스레드 인증·로그아웃·탈퇴는 계정 설정(/me/settings)에 둔다.
export default async function MePage() {
  const [viewer, fandomTags] = await Promise.all([requireMember("/me"), getFandomTags()]);
  const supabase = await createClient();
  const [{ data: mine }, { data: myBrags }] = await Promise.all([
    supabase
      .from("schedules")
      .select("id, title, starts_on, ends_on, status, moderated_at, image_paths")
      .eq("author_id", viewer.id)
      .order("starts_on", { ascending: false })
      .limit(100),
    supabase
      .from("brags")
      .select("id, kind, photo_paths, name_ko, price, moderated_at")
      .eq("author_id", viewer.id)
      .order("created_at", { ascending: false })
      .limit(120),
  ]);
  const bragIds = (myBrags ?? []).map((b) => b.id);
  const { data: likeRows } = bragIds.length ? await supabase.rpc("like_counts", { p_kind: "brag", p_ids: bragIds }) : { data: [] };
  const likes = (likeRows ?? []).reduce((sum, r) => sum + Number(r.likes), 0);

  const schedules: MySchedule[] = (mine ?? []).map((s) => ({
    id: s.id,
    href: s.status === "published" ? `/schedule/${s.id}` : `/schedule/${s.id}/edit`,
    title: s.title,
    period: formatPeriod(s.starts_on, s.ends_on),
    thumbUrl: s.image_paths?.[0] ? (mediaUrl(thumbPathOf(s.image_paths[0])) ?? mediaUrl(s.image_paths[0])) : null,
    state: s.moderated_at ? "hidden" : s.status !== "published" ? "private" : null,
  }));
  const toBrag = (b: NonNullable<typeof myBrags>[number]): MyBrag => ({
    id: b.id,
    href: b.kind === "pick" ? `/recommend/${b.id}` : `/brag/${b.id}`,
    photoUrl: bragPhotoUrl(b.photo_paths[0]),
    name: b.name_ko,
    priceText: b.price != null ? `${b.price.toLocaleString("ko-KR")}원` : null,
    hidden: !!b.moderated_at,
  });
  const brags = (myBrags ?? []).filter((b) => b.kind !== "pick").map(toBrag);
  const picks = (myBrags ?? []).filter((b) => b.kind === "pick").map(toBrag);
  const days = daysSince(viewer.profile.createdAt);
  const { nickname, threadsHandle, banned } = viewer.profile;

  return (
    <PageShell width="wide">
      <div className={styles.layout}>
        <aside className={styles.profile} aria-label="내 프로필">
          <div className={styles.who}>
            <Avatar name={nickname} size="xl" isDecorative />
            <h1 className={styles.name}>{nickname}</h1>
            {threadsHandle ? (
              <a href={threadsProfileUrl(threadsHandle)} target="_blank" rel="noopener noreferrer" className={styles.threadsLink} aria-label={`스레드 @${threadsHandle} (인증됨, 새 창)`}>
                @{threadsHandle}
                <VerifiedIcon />
              </a>
            ) : (
              <Link href="/me/settings#threads" className={styles.threadsAsk}>
                스레드 아이디 인증하기
              </Link>
            )}
          </div>

          <dl className={styles.stats}>
            <div>
              <dt>올린 글</dt>
              <dd>{schedules.length + brags.length + picks.length}</dd>
            </div>
            <div>
              <dt>받은 좋아요</dt>
              <dd>{likes}</dd>
            </div>
            <div>
              <dt>덕킵</dt>
              <dd>{days}일째</dd>
            </div>
          </dl>

          <MyWorks tags={fandomTags} compact />

          <div className={styles.quick}>
            {PUSH_ENABLED ? (
              <Button href="/notifications" variant="secondary" size="sm" isFullWidth>
                알림 설정
              </Button>
            ) : null}
            <Button href="/saved" variant="secondary" size="sm" isFullWidth>
              저장한 것
            </Button>
          </div>
          <Link href="/me/settings" className={styles.settingsLink}>
            계정 설정
            <ChevronRightIcon />
          </Link>
        </aside>

        <div className={styles.main}>
          {banned ? (
            <p className={styles.warn} role="alert">
              이용이 정지된 계정이에요. 글 올리기·좋아요·신고를 쓸 수 없어요. 문의하기로 알려 주세요.
            </p>
          ) : null}
          <MyActivity schedules={schedules} brags={brags} picks={picks} canPost={!banned} />
        </div>
      </div>
    </PageShell>
  );
}

/** 가입한 날을 1일째로 센 날수(로그인한 사람만 보는 화면이라 요청마다 계산한다) */
function daysSince(iso: string): number {
  return Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000) + 1);
}
