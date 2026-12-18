import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { BragDetailView } from "@/components/brag/brag-detail";
import { getBrag, getBrags } from "@/lib/brag";

type Params = { id: string };

export async function generateStaticParams(): Promise<Params[]> {
  const list = await getBrags(30);
  return list.length ? list.map((b) => ({ id: String(b.id) })) : [{ id: "0" }];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const b = await getBrag(Number((await params).id));
  if (!b) return {};
  return {
    title: `${b.authorThreads ? `@${b.authorThreads}` : (b.author ?? "회원")} 님의 굿즈 자랑`,
    description: b.body.slice(0, 120) || "덕킵 굿즈 자랑",
    alternates: { canonical: b.href },
    openGraph: { images: [b.photoUrls[0]] },
  };
}

// 자랑글 하나(예: /brag/12). 좁은 화면: 글쓴이 → 사진 → 좋아요 → 글·태그 → 구매처 / 넓은 화면: 왼쪽 사진, 오른쪽 글.
// 아래에 다른 자랑 4개를 이어 붙여 계속 둘러보게 한다.
export default function BragPage({ params }: { params: Promise<Params> }) {
  return (
    <PageShell width="wide">
      <Suspense fallback={<Skeleton lines={5} />}>
        <BragById params={params} />
      </Suspense>
    </PageShell>
  );
}

async function BragById({ params }: { params: Promise<Params> }) {
  return <BragDetailView id={Number((await params).id)} kind="brag" />;
}
