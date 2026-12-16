import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Button, Carousel, Skeleton, Tag, TagGroup, TextButton } from "@otbon/react";
import { ExternalIcon } from "@/components/icons";
import { PageShell } from "@/components/page-shell";
import { BragOwnerActions } from "@/components/brag/brag-owner-actions";
import { AuthorName } from "@/components/member/author-name";
import { LikeButton } from "@/components/member/like-button";
import { ReportButton } from "@/components/member/report-button";
import { getBrag, getBrags } from "@/lib/brag";
import styles from "@/components/brag/brag.module.css";

type Params = { id: string };

export async function generateStaticParams(): Promise<Params[]> {
  const list = await getBrags(30);
  return list.length ? list.map((b) => ({ id: String(b.id) })) : [{ id: "0" }];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const b = await getBrag(Number((await params).id));
  if (!b) return {};
  return {
    title: `${b.author ?? "회원"} 님의 굿즈 자랑`,
    description: b.body.slice(0, 120) || "덕킵 굿즈 자랑",
    alternates: { canonical: b.href },
    openGraph: { images: [b.photoUrls[0]] },
  };
}

// 자랑글 하나(예: /brag/12). 사진을 넘겨 보고, 좋아요·신고를 할 수 있다.
export default function BragPage({ params }: { params: Promise<Params> }) {
  return (
    <PageShell>
      <Suspense fallback={<Skeleton lines={5} />}>
        <BragDetailView params={params} />
      </Suspense>
    </PageShell>
  );
}

async function BragDetailView({ params }: { params: Promise<Params> }) {
  const b = await getBrag(Number((await params).id));
  if (!b) notFound();
  const date = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", timeZone: "Asia/Seoul" }).format(new Date(b.createdAt));

  return (
    <article className={styles.detail}>
      {b.photoUrls.length > 1 ? (
        <Carousel label="자랑 사진" indicator="counter">
          {b.photoUrls.map((url, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={url} src={url} alt={`사진 ${i + 1}`} className={styles.slide} />
          ))}
        </Carousel>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={b.photoUrls[0]} alt="자랑 사진" className={styles.slide} />
      )}
      {b.body ? <p className={styles.body}>{b.body}</p> : null}
      {b.tags.length ? (
        <TagGroup label="태그">
          {b.tags.map((t) => (
            <Tag key={t.name} id={t.name} href={`/tag/${encodeURIComponent(t.name)}`}>
              {`#${t.name}`}
            </Tag>
          ))}
        </TagGroup>
      ) : null}
      {b.linkUrl ? (
        <Button href={b.linkUrl} isExternal variant="secondary" size="sm" iconEnd={<ExternalIcon />}>
          구매처 열기
        </Button>
      ) : null}
      <div className={styles.actions}>
        <LikeButton kind="brag" id={b.id} path={b.href} />
        <BragOwnerActions id={b.id} authorId={b.authorId} />
      </div>
      <footer className={styles.byline}>
        <span>
          <AuthorName nickname={b.author ?? "회원"} threads={b.authorThreads} /> 님 · {date}
        </span>
        <ReportButton kind="brag" id={b.id} path={b.href} />
      </footer>
      <TextButton href="/brag" variant="neutral" size="sm">
        다른 자랑 보기
      </TextButton>
    </article>
  );
}
