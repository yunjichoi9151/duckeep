import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Avatar, Carousel, Skeleton, Tag, TagGroup, TextButton } from "@otbon/react";
import { bunjangSearchUrl, mercaringSearchUrl } from "@duckeep/shared";
import { ChevronRightIcon, ExternalIcon, SearchIcon } from "@/components/icons";
import { BragCardGrid } from "@/components/brag/brag-card";
import { PageShell } from "@/components/page-shell";
import { BragOwnerActions } from "@/components/brag/brag-owner-actions";
import { AuthorName } from "@/components/member/author-name";
import { LikeButton } from "@/components/member/like-button";
import { ReportButton } from "@/components/member/report-button";
import { getBrag, getBrags, getBragsWithLikes } from "@/lib/brag";
import { byPopular } from "@/lib/brag-rank";
import styles from "@/components/brag/brag.module.css";
import more from "@/components/more-section.module.css";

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

// 자랑글 하나(예: /brag/12). 좁은 화면: 글쓴이 → 사진 → 좋아요 → 글·태그 → 구매처 / 넓은 화면: 왼쪽 사진, 오른쪽 글.
// 아래에 다른 자랑 4개를 이어 붙여 계속 둘러보게 한다.
export default function BragPage({ params }: { params: Promise<Params> }) {
  return (
    <PageShell width="wide">
      <Suspense fallback={<Skeleton lines={5} />}>
        <BragDetailView params={params} />
      </Suspense>
    </PageShell>
  );
}

async function BragDetailView({ params }: { params: Promise<Params> }) {
  const id = Number((await params).id);
  const [b, all] = await Promise.all([getBrag(id), getBragsWithLikes(30)]);
  if (!b) notFound();
  const date = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", timeZone: "Asia/Seoul" }).format(new Date(b.createdAt));
  const others = all.filter((x) => x.id !== b.id).sort(byPopular).slice(0, 4);
  const byline = (
    <div className={styles.author}>
      <Avatar name={b.author ?? "회원"} size="md" isDecorative />
      <span className={styles.authorText}>
        <AuthorName nickname={b.author ?? "회원"} threads={b.authorThreads} />
        <span className={styles.date}>{date}</span>
      </span>
    </div>
  );

  return (
    <>
      <article className={styles.detail}>
        <div className={styles.mobileOnly}>{byline}</div>
        <div className={styles.media}>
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
        </div>
        <div className={styles.text}>
          <div className={styles.desktopOnly}>{byline}</div>
          <div className={styles.actions}>
            <LikeButton kind="brag" id={b.id} path={b.href} />
            <BragOwnerActions id={b.id} authorId={b.authorId} />
          </div>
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
            <a href={b.linkUrl} target="_blank" rel="noopener noreferrer nofollow" className={styles.linkRow}>
              <ExternalIcon />
              <span className={styles.linkText}>
                구매처 <span className={styles.linkHost}>· {hostOf(b.linkUrl)}</span>
              </span>
              <ChevronRightIcon />
            </a>
          ) : null}
          {b.nameKo || b.nameJa ? (
            <section className={styles.find} aria-labelledby="brag-find">
              <h2 id="brag-find" className={styles.findTitle}>
                이 굿즈 찾아보기
                <span className={styles.findName}>{b.nameKo ?? b.nameJa}</span>
              </h2>
              {b.nameKo ? (
                <a href={bunjangSearchUrl(b.nameKo)} target="_blank" rel="noopener noreferrer nofollow" className={styles.linkRow}>
                  <SearchIcon />
                  <span className={styles.linkText}>
                    번개장터에서 찾기 <span className={styles.linkHost}>· 국내 중고, 낮은 가격순</span>
                  </span>
                  <ChevronRightIcon />
                </a>
              ) : null}
              {b.nameJa ? (
                <a href={mercaringSearchUrl(b.nameJa)} target="_blank" rel="noopener noreferrer nofollow" className={styles.linkRow}>
                  <SearchIcon />
                  <span className={styles.linkText}>
                    메루카링에서 찾기 <span className={styles.linkHost}>· 메루카리 직구, 낮은 가격순·새 상품</span>
                  </span>
                  <ChevronRightIcon />
                </a>
              ) : null}
              <p className={styles.findNote}>글쓴이가 적은 이름으로 검색한 결과예요. 같은 굿즈인지 사진을 꼭 확인해 주세요.</p>
            </section>
          ) : null}
          <div className={styles.report}>
            <ReportButton kind="brag" id={b.id} path={b.href} />
          </div>
        </div>
      </article>

      {others.length ? (
        <section className={more.more} aria-labelledby="more-brags">
          <div className={more.moreHead}>
            <h2 id="more-brags" className={more.moreTitle}>
              다른 굿즈 자랑
            </h2>
            <TextButton href="/brag" variant="neutral" size="sm">
              전체
            </TextButton>
          </div>
          <BragCardGrid brags={others} />
        </section>
      ) : null}
    </>
  );
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
