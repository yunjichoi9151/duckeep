import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Skeleton } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { getAllSeriesPosts, getSeriesList, getSeriesPosts } from "@/lib/content";
import { getPickCards } from "@/lib/brag";
import { RecommendView } from "./recommend-view";

type Params = { series: string };

export async function generateStaticParams(): Promise<Params[]> {
  const list = await getSeriesList();
  return list.length ? list.map((s) => ({ series: s.slug })) : [{ series: "pick" }];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const data = await getSeriesPosts((await params).series);
  return data ? { title: data.name, description: `${data.name} 게시물 ${data.posts.length}개` } : {};
}

// 추천 중 한 종류(시리즈) 목록. 메뉴의 "추천"은 전체(/recommend)로 가고, 위 칩으로 종류를 오간다.
export default function SeriesPage({ params }: { params: Promise<Params> }) {
  return (
    <PageShell width="wide">
      <Suspense fallback={<Skeleton lines={3} />}>
        <SeriesContent params={params} />
      </Suspense>
    </PageShell>
  );
}

async function SeriesContent({ params }: { params: Promise<Params> }) {
  const slug = (await params).series;
  // 칩으로 다른 종류도 바로 거를 수 있게 전체 글을 넘기고, 처음엔 이 종류로 걸러 보여 준다
  const [data, all, picks, series] = await Promise.all([getSeriesPosts(slug), getAllSeriesPosts(), getPickCards(), getSeriesList()]);
  if (!data) notFound();
  return <RecommendView current={slug} posts={all} picks={picks} series={series} />;
}
