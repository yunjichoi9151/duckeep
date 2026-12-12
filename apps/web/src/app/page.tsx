import { Badge, Card, CardBody, CardMedia, CardMeta, CardTitle, EmptyState, Tag, TagGroup } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { PostList } from "@/components/post-list";
import { SearchForm } from "@/components/search-form";
import { ProfileCard } from "@/components/profile-card";
import { NowOn } from "@/components/now-on";
import { getLatestPosts, getMapData, getSeriesList, getSiteProfile } from "@/lib/content";
import styles from "./page.module.css";

// 홈(프로필 링크). 스레드·인스타 프로필에 거는 주소다.
// 맨 위 프로필 → 검색 → 가장 최근 게시물 크게 → 그 전 게시물 목록
export default async function HomePage() {
  const [profile, posts, series, map] = await Promise.all([getSiteProfile(), getLatestPosts(), getSeriesList(), getMapData()]);
  // 기간이 있는 장소만 넘긴다(진행 중인지는 브라우저에서 오늘 날짜로 고른다)
  const timed = map.places.filter((p) => p.startsOn || p.endsOn);
  const [latest, ...rest] = posts;

  return (
    <PageShell>
      <ProfileCard profile={profile} />

      <SearchForm />

      {/* 시리즈 바로가기. 게시물이 쌓이면 시리즈별로 모아 본다 */}
      {series.length > 1 ? (
        <div className={styles.seriesChips}>
          <TagGroup label="시리즈">
            {series.map((s) => (
              <Tag key={s.slug} id={s.slug} href={`/${s.slug}`}>
                {`${s.name} ${s.count}`}
              </Tag>
            ))}
          </TagGroup>
        </div>
      ) : null}

      {latest ? (
        <>
          <section className={styles.section} aria-labelledby="latest-title">
            <h2 id="latest-title" className={styles.sectionTitle}>
              새로 올라왔어요
            </h2>
            <Card variant="elevated" padding="md" href={latest.href}>
              {latest.coverUrl ? <CardMedia src={latest.coverUrl} aspectRatio="4 / 3" /> : null}
              <CardBody>
                <span className={styles.heroMeta}>
                  <Badge tone="accent">NEW</Badge>
                  {latest.label ?? latest.seriesName}
                </span>
                <CardTitle level={3}>{latest.title}</CardTitle>
                {latest.summary ? <CardMeta>{latest.summary}</CardMeta> : null}
              </CardBody>
            </Card>
          </section>

          <NowOn places={timed} />

          {rest.length ? (
            <section className={styles.section} aria-labelledby="recent-title">
              <h2 id="recent-title" className={styles.sectionTitle}>
                최근 게시물
              </h2>
              <PostList posts={rest} label="최근 게시물" />
            </section>
          ) : null}
        </>
      ) : (
        <div className={styles.empty}>
          <EmptyState title="첫 게시물을 준비하고 있어요" description="스레드·인스타에서 소개한 덕질템과 장소가 여기에 모여요." />
        </div>
      )}
    </PageShell>
  );
}
