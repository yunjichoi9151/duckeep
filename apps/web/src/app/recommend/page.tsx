import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { getAllSeriesPosts, getSeriesList } from "@/lib/content";
import { ALL_KEY, RecommendView } from "../[series]/recommend-view";

export const metadata: Metadata = { title: "추천", description: "덕킵이 직접 써 보고, 가 보고 고른 덕질템·굿즈·장소" };

// 추천 전체. 메뉴의 "추천"이 여기로 온다. 모든 종류의 게시물을 최신순으로 한데 보여 준다.
export default function RecommendPage() {
  return (
    <PageShell width="wide">
      <Suspense fallback={<Skeleton lines={3} />}>
        <AllContent />
      </Suspense>
    </PageShell>
  );
}

async function AllContent() {
  const [posts, series] = await Promise.all([getAllSeriesPosts(), getSeriesList()]);
  return <RecommendView current={ALL_KEY} name="전체" posts={posts} series={series} />;
}
