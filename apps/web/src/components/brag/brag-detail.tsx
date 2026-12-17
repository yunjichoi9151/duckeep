// 굿즈 자랑·추천템 글 하나 화면(같은 표·같은 모양). 추천템이면 분류·이름·가격을 위에 둔다.
import { notFound, redirect } from "next/navigation";
import { Avatar, Carousel, Tag, TagGroup, TextButton } from "@otbon/react";
import { bunjangSearchUrl, formatPrice, mercaringSearchUrl } from "@duckeep/shared";
import { ChevronRightIcon, ExternalIcon, SearchIcon } from "@/components/icons";
import { BragCardGrid } from "@/components/brag/brag-card";
import { BragOwnerActions } from "@/components/brag/brag-owner-actions";
import { AuthorName } from "@/components/member/author-name";
import { LikeButton } from "@/components/member/like-button";
import { ReportButton } from "@/components/member/report-button";
import { getBrag, getBragsWithLikes, PICK_CATEGORIES, type BragKind } from "@/lib/brag";
import { byPopular } from "@/lib/brag-rank";
import styles from "@/components/brag/brag.module.css";
import more from "@/components/more-section.module.css";

export async function BragDetailView({ id, kind }: { id: number; kind: BragKind }) {
  const [b, all] = await Promise.all([getBrag(id), getBragsWithLikes(30, kind)]);
  if (!b) notFound();
  // 자랑 주소로 추천템을 열었거나 그 반대면 맞는 주소로 보낸다(신고 화면 링크 등)
  if (b.kind !== kind) redirect(b.href);
  const isPick = kind === "pick";
  const category = PICK_CATEGORIES.find((c) => c.id === b.category)?.label;
  const date = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", timeZone: "Asia/Seoul" }).format(new Date(b.createdAt));
  const others = all.filter((x) => x.id !== b.id).sort(byPopular).slice(0, 4);
  const byline = (
    <div className={styles.author}>
      <Avatar name={b.author ?? "회원"} src={b.authorAvatar ?? undefined} size="md" isDecorative />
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
            <Carousel label={isPick ? "추천템 사진" : "자랑 사진"} indicator="counter">
              {b.photoUrls.map((url, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={url} src={url} alt={`사진 ${i + 1}`} className={styles.slide} />
              ))}
            </Carousel>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.photoUrls[0]} alt={isPick ? "추천템 사진" : "자랑 사진"} className={styles.slide} />
          )}
        </div>
        <div className={styles.text}>
          <div className={styles.desktopOnly}>{byline}</div>
          {isPick ? (
            <div className={styles.pickHead}>
              {category ? <span className={styles.pickCategory}>{category}</span> : null}
              <h1 className={styles.pickName}>{b.nameKo}</h1>
              {b.price != null ? <p className={styles.pickPrice}>{formatPrice(b.price, "KRW")}</p> : null}
            </div>
          ) : null}
          <div className={styles.actions}>
            <LikeButton kind="brag" id={b.id} path={b.href} />
            <BragOwnerActions id={b.id} authorId={b.authorId} kind={kind} />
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
          {!isPick && (b.nameKo || b.nameJa) ? (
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
              <p className={styles.findNote}>글쓴이가 적은 이름(메루카링은 작품·굿즈 종류의 일본어 이름)으로 찾은 결과예요. 같은 굿즈인지 사진을 꼭 확인해 주세요.</p>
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
              {isPick ? "다른 추천템" : "다른 굿즈 자랑"}
            </h2>
            <TextButton href={isPick ? "/recommend?show=members" : "/brag"} variant="neutral" size="sm">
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
