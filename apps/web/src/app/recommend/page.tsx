import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { getAllSeriesPosts, getSeriesList } from "@/lib/content";
import { getPickCards } from "@/lib/brag";
import { RecommendView, MEMBERS_KEY } from "../[series]/recommend-view";

export const metadata: Metadata = { title: "추천", description: "덕후들이 직접 써 보고 고른 덕질템과 덕질 정보" };

type Search = Promise<{ show?: string }>;

// 추천 전체. 메뉴의 "추천"이 여기로 온다. 운영자 글과 회원 추천템을 최신순으로 한데 보여 준다.
// ?show=members면 처음부터 회원 추천템만 보여 준다.
export default function RecommendPage({ searchParams }: { searchParams: Search }) {
  return (
    <PageShell width="wide">
      <Suspense fallback={<Skeleton lines={3} />}>
        <AllContent searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function AllContent({ searchParams }: { searchParams: Search }) {
  const [posts, picks, series, { show }] = await Promise.all([getAllSeriesPosts(), getPickCards(), getSeriesList(), searchParams]);
  return <RecommendView current={show === "members" ? MEMBERS_KEY : "@all"} posts={posts} picks={picks} series={series} />;
}
