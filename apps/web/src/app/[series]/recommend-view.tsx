// 추천 목록 화면 공통: 제목, 종류 칩(전체·덕질템·굿즈 소개…), 게시물 격자, 소개 요청 상자.
// 전체(/recommend)와 종류별(/pick 등)이 같은 모양을 쓴다.
import { Button, EmptyState, Tag, TagGroup } from "@otbon/react";
import { PostGrid } from "@/components/post-grid";
import type { PostCard, SeriesSummary } from "@/lib/content";
import styles from "./page.module.css";

export const ALL_KEY = "@all";

type Props = { current: string; name: string; posts: PostCard[]; series: SeriesSummary[] };

export function RecommendView({ current, name, posts, series }: Props) {
  return (
    <>
      <div className={styles.head}>
        <h1 className={styles.title}>추천</h1>
        <p className={styles.caption}>덕킵이 직접 써 보고, 가 보고 고른 것들이에요</p>
      </div>
      {series.length > 1 ? (
        <TagGroup label="추천 종류" selectionMode="single" disallowEmptySelection selectedKeys={[current]}>
          {[{ slug: ALL_KEY, name: "전체", href: "/recommend" }, ...series.map((s) => ({ slug: s.slug, name: s.name, href: `/${s.slug}` }))].map((s) => (
            <Tag key={s.slug} id={s.slug} href={s.href}>
              {s.name}
            </Tag>
          ))}
        </TagGroup>
      ) : null}
      <p className={styles.count}>
        {name} {posts.length}개
      </p>
      {posts.length ? <PostGrid posts={posts} label={name} /> : <EmptyState title="아직 게시물이 없어요" />}
      <div className={styles.suggest}>
        <div>
          <b>소개해 줬으면 하는 게 있나요?</b>
          <p>써 보고 좋았던 덕질템이나 가 볼 만한 곳을 알려 주시면 확인 후 소개해요</p>
        </div>
        <Button href="/contact" variant="secondary" size="sm">
          알려 주기
        </Button>
      </div>
    </>
  );
}
