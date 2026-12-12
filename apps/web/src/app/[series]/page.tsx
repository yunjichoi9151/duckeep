import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { EmptyState, Skeleton } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { PostList } from "@/components/post-list";
import { getSeriesList, getSeriesPosts } from "@/lib/content";
import styles from "./page.module.css";

type Params = { series: string };

export async function generateStaticParams(): Promise<Params[]> {
  const list = await getSeriesList();
  return list.length ? list.map((s) => ({ series: s.slug })) : [{ series: "pick" }];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const data = await getSeriesPosts((await params).series);
  return data ? { title: data.name, description: `${data.name} 게시물 ${data.posts.length}개` } : {};
}

// 시리즈 목록(예: /pick → 덕질템 전체). 홈의 시리즈 칩과 게시물 화면의 시리즈 이름에서 들어온다.
export default function SeriesPage({ params }: { params: Promise<Params> }) {
  return (
    <PageShell>
      <Suspense fallback={<Skeleton lines={3} />}>
        <SeriesContent params={params} />
      </Suspense>
    </PageShell>
  );
}

async function SeriesContent({ params }: { params: Promise<Params> }) {
  const data = await getSeriesPosts((await params).series);
  if (!data) notFound();
  return (
    <>
      <h1 className={styles.title}>
        {data.name} <span className={styles.count}>{data.posts.length}개</span>
      </h1>
      {data.posts.length ? (
        <PostList posts={data.posts} label={data.name} />
      ) : (
        <div className={styles.empty}>
          <EmptyState title="아직 게시물이 없어요" />
        </div>
      )}
    </>
  );
}
