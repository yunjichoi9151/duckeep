import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Skeleton, TextButton } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { PostView } from "@/components/post/post-view";
import { ViewTracker } from "@/components/post/view-tracker";
import { getPost, getRecentPostParams, getSeriesPosts, getSiteProfile } from "@/lib/content";
import { PostGrid } from "@/components/post-grid";
import styles from "@/components/more-section.module.css";

type Params = { series: string; key: string };

// 최근 게시물은 빌드 때 미리 만들고, 나머지는 처음 열릴 때 만들어 캐시한다.
// 공개 게시물이 하나도 없을 때도 빌드가 되도록 없는 주소 하나를 넣어 둔다(열면 404).
export async function generateStaticParams(): Promise<Params[]> {
  const params = await getRecentPostParams();
  return params.length ? params : [{ series: "pick", key: "0" }];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { series, key } = await params;
  const post = await getPost(series, key);
  if (!post) return {};
  const title = post.label ? `[${post.label}] ${post.title}` : post.title;
  const description = post.summary || `${post.seriesName} · 소개한 것 ${post.items.length}개`;
  return {
    title,
    description,
    alternates: { canonical: post.href },
    openGraph: {
      title,
      description,
      url: post.href,
      type: "article",
      siteName: "Duckeep",
      locale: "ko_KR",
      images: post.coverUrl ? [{ url: post.coverUrl }] : undefined,
    },
    twitter: { card: post.coverUrl ? "summary_large_image" : "summary" },
  };
}

// 틀(머리글·바닥글)은 바로 보여 주고, 주소에 따라 달라지는 본문은 Suspense 안에서 그린다.
export default function PostPage({ params }: { params: Promise<Params> }) {
  return (
    <PageShell width="wide">
      <Suspense fallback={<Skeleton variant="rect" height="60vw" />}>
        <PostContent params={params} />
      </Suspense>
    </PageShell>
  );
}

async function PostContent({ params }: { params: Promise<Params> }) {
  const { series, key } = await params;
  const [post, profile, list] = await Promise.all([getPost(series, key), getSiteProfile(), getSeriesPosts(series)]);
  if (!post) notFound();
  const others = (list?.posts ?? []).filter((p) => p.id !== post.id).slice(0, 4);

  return (
    <>
      <PostView post={post} affiliateNotice={profile.affiliateNotice} />
      <ViewTracker postId={post.id} />
      {others.length ? (
        <section className={styles.more} aria-labelledby="more-posts">
          <div className={styles.moreHead}>
            <h2 id="more-posts" className={styles.moreTitle}>
              다른 {list?.name ?? "추천"}
            </h2>
            <TextButton href={`/${series}`} variant="neutral" size="sm">
              전체
            </TextButton>
          </div>
          <PostGrid posts={others} label={`다른 ${list?.name ?? "추천"}`} />
        </section>
      ) : null}
    </>
  );
}
