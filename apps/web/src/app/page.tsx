import { Badge, Card, CardBody, CardMedia, CardMeta, CardTitle, EmptyState, Tag, TagGroup } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { PostList } from "@/components/post-list";
import { SearchForm } from "@/components/search-form";
import { ProfileCard } from "@/components/profile-card";
import { ThisWeek } from "@/components/schedule/this-week";
import { getLatestPosts, getSchedules, getSeriesList, getSiteProfile } from "@/lib/content";
import styles from "./page.module.css";
import { keepNumbers } from "@/lib/text";

// 홈(프로필 링크). 스레드·인스타 프로필에 거는 주소다.
// 맨 위 프로필 → 검색 → 가장 최근 게시물 크게 → 이번 주 일정 → 그 전 게시물 목록
export default async function HomePage() {
  const [profile, posts, series, schedules] = await Promise.all([getSiteProfile(), getLatestPosts(), getSeriesList(), getSchedules()]);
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
                {s.name}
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
                </span>
                <CardTitle level={3}>{keepNumbers(latest.title)}</CardTitle>
                {latest.summary ? <CardMeta>{latest.summary}</CardMeta> : null}
              </CardBody>
            </Card>
          </section>

          <ThisWeek schedules={schedules} />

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
