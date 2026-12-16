import { EmptyState } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { SearchForm } from "@/components/search-form";
import { FavoriteChips } from "@/components/home/favorite-chips";
import { PosterRail } from "@/components/home/poster-rail";
import { PopularBrags } from "@/components/home/popular-brags";
import { LatestPicks } from "@/components/home/latest-picks";
import { getPopularBrags } from "@/lib/brag";
import { getFandomTags, getLatestPosts, getPopularTagNames, getSchedules, getSeriesList } from "@/lib/content";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import { PUSH_ENABLED } from "@/lib/push-config";
import { NotificationNudge } from "@/components/home/notification-nudge";
import styles from "@/components/home/home.module.css";

// 홈. 스레드에서 들어온 사람이 "지금 뭐가 열려 있고, 다른 덕후들은 뭘 올렸는지"를 먼저 보게 한다.
// 검색 → 최애 칩 → 이번 주 덕질 일정 → (회색 띠) → 지금 뜨는 굿즈 자랑 | 덕킵이 고른 추천
// 좁은 화면은 한 줄로 쌓고, 넓은 화면은 자랑·추천을 두 칸으로 나란히 둔다.
export default async function HomePage() {
  const [posts, series, schedules, brags, popular, fandom] = await Promise.all([
    getLatestPosts(3),
    getSeriesList(),
    getSchedules(),
    getPopularBrags(3),
    getPopularTagNames(),
    getFandomTags(),
  ]);
  // 최애 후보: 작품·캐릭터 태그만, 게시물에 많이 쓰인 순서로
  const fandomNames = new Set(fandom.map((t) => t.name));
  const suggestions = [...popular.filter((n) => fandomNames.has(n)), ...fandom.map((t) => t.name).filter((n) => !popular.includes(n))];

  return (
    <PageShell width="wide">
      <div className={styles.top}>
        {PUSH_ENABLED ? <NotificationNudge /> : null}
        <SearchForm variant="search" />
        <FavoriteChips popular={suggestions} />
      </div>

      <PosterRail schedules={schedules} />

      <div className={styles.band} aria-hidden="true" />

      <div className={styles.columns}>
        <PopularBrags brags={brags} canPost={MEMBERS_ENABLED} />
        <LatestPicks posts={posts} moreHref={`/${series[0]?.slug ?? "pick"}`} />
      </div>

      {!posts.length && !schedules.length ? (
        <EmptyState title="첫 게시물을 준비하고 있어요" description="스레드·인스타에서 소개한 덕질템과 장소가 여기에 모여요." />
      ) : null}
    </PageShell>
  );
}
