import { EmptyState } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { HomeSchedules } from "@/components/home/home-schedules";
import { PopularBrags } from "@/components/home/popular-brags";
import { LatestPicks } from "@/components/home/latest-picks";
import { getPickCards, getPopularBrags } from "@/lib/brag";
import { getFandomTags, getLatestPosts, getRenderDay, getSchedules } from "@/lib/content";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import { PUSH_ENABLED } from "@/lib/push-config";
import { NotificationNudge } from "@/components/home/notification-nudge";
import styles from "@/components/home/home.module.css";

// 홈. 스레드에서 들어온 사람이 "지금 뭐가 열려 있고, 다른 덕후들은 뭘 올렸는지"를 먼저 보게 한다.
// 작품 칩(아래 일정을 거른다) → 이번 주 덕질 일정 → (회색 띠) → 지금 뜨는 굿즈 자랑 | 덕후들의 추천템
// 좁은 화면은 한 줄로 쌓고, 넓은 화면은 자랑·추천을 두 칸으로 나란히 둔다.
export default async function HomePage() {
  const [latest, picks, schedules, brags, fandom, renderDay] = await Promise.all([getLatestPosts(3), getPickCards(3), getSchedules(), getPopularBrags(3), getFandomTags(), getRenderDay()]);
  // 운영자 글과 회원 추천템을 최신순으로 섞어 3개
  const posts = [...latest, ...picks].sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "")).slice(0, 3);

  return (
    <PageShell width="wide">
      {/* 안내가 없을 때 빈 칸이 생기지 않게 감싸지 않는다(본문 칸 사이 간격이 한 번 더 들어감) */}
      {PUSH_ENABLED ? <NotificationNudge /> : null}

      <HomeSchedules schedules={schedules} fandomTags={fandom} renderDay={renderDay} />

      <div className={styles.band} aria-hidden="true" />

      <div className={styles.columns}>
        <PopularBrags brags={brags} canPost={MEMBERS_ENABLED} />
        <LatestPicks posts={posts} moreHref="/recommend" />
      </div>

      {!posts.length && !schedules.length ? (
        <EmptyState title="첫 게시물을 준비하고 있어요" description="스레드·인스타에서 소개한 덕질템과 장소가 여기에 모여요." />
      ) : null}
    </PageShell>
  );
}
