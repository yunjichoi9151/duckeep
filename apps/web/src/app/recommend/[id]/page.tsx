import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { BragDetailView } from "@/components/brag/brag-detail";
import { getBrag, getBrags } from "@/lib/brag";

type Params = { id: string };

export async function generateStaticParams(): Promise<Params[]> {
  const list = await getBrags(100, undefined, "pick");
  return list.length ? list.map((b) => ({ id: String(b.id) })) : [{ id: "0" }];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const b = await getBrag(Number((await params).id));
  if (!b || b.kind !== "pick") return {};
  return {
    title: b.nameKo ?? "추천템",
    description: b.body.slice(0, 120) || "덕후들의 추천템",
    alternates: { canonical: b.href },
    openGraph: { images: [b.photoUrls[0]] },
  };
}

// 회원 추천템 하나(예: /recommend/12). 굿즈 자랑과 같은 화면에 분류·이름·가격을 더한다.
export default function PickPage({ params }: { params: Promise<Params> }) {
  return (
    <PageShell width="wide">
      <Suspense fallback={<Skeleton lines={5} />}>
        <PickById params={params} />
      </Suspense>
    </PageShell>
  );
}

async function PickById({ params }: { params: Promise<Params> }) {
  return <BragDetailView id={Number((await params).id)} kind="pick" />;
}
