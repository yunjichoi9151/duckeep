// 굿즈 자랑·추천템 글 하나 화면(같은 표·같은 모양). 추천템이면 분류·이름·가격을 위에 둔다.
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { Avatar, Carousel, TextButton } from "@otbon/react";
import { bunjangSearchUrl, formatPrice, mercaringSearchUrl } from "@duckeep/shared";
import { ChevronRightIcon, ExternalIcon } from "@/components/icons";
import { ShareButton } from "@/components/post/share-button";
import { BragCardGrid } from "@/components/brag/brag-card";
import { BragOwnerActions } from "@/components/brag/brag-owner-actions";
import { AuthorName } from "@/components/member/author-name";
import { LikeButton } from "@/components/member/like-button";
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
  // 글쓴이 줄: 프로필 사진·이름·날짜, 오른쪽에 공유와 ⋯(내 글이면 고치기·지우기, 남의 글이면 신고)
  const byline = (
    <div className={styles.author}>
      <Avatar name={b.author ?? "회원"} src={b.authorAvatar ?? undefined} size="md" isDecorative />
      <span className={styles.authorText}>
        <AuthorName nickname={b.author ?? "회원"} threads={b.authorThreads} />
        <span className={styles.date}>{date}</span>
      </span>
      <span className={styles.authorTools}>
        <ShareButton title={b.nameKo ?? (isPick ? "추천템" : "굿즈 자랑")} path={b.href} iconOnly />
        <BragOwnerActions id={b.id} authorId={b.authorId} kind={kind} path={b.href} />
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
          {b.body ? <p className={styles.body}>{b.body}</p> : null}
          {b.tags.length ? (
            <p className={styles.tagLinks}>
              {b.tags.map((t) => (
                <Link key={t.name} href={`/tag/${encodeURIComponent(t.name)}`}>{`#${t.name}`}</Link>
              ))}
            </p>
          ) : null}
          <div className={styles.actions}>
            <LikeButton kind="brag" id={b.id} path={b.href} />
          </div>
          {b.linkUrl ? (
            <a href={b.linkUrl} target="_blank" rel="noopener noreferrer nofollow" className={styles.buyRow}>
              <span className={styles.buyText}>
                <b>구매처</b>
                <span>{hostOf(b.linkUrl)}</span>
              </span>
              <ExternalIcon />
            </a>
          ) : null}
          {!isPick && (b.nameKo || b.nameJa) ? (
            <section className={styles.find} aria-labelledby="brag-find">
              <h2 id="brag-find" className={styles.findTitle}>
                이 굿즈 찾아보기
              </h2>
              <div className={styles.findGrid}>
                {b.nameKo ? (
                  <a href={bunjangSearchUrl(b.nameKo)} target="_blank" rel="noopener noreferrer nofollow" className={styles.findTile}>
                    <b>번개장터</b>
                    <span>국내 중고</span>
                    <ChevronRightIcon />
                  </a>
                ) : null}
                {b.nameJa ? (
                  <a href={mercaringSearchUrl(b.nameJa)} target="_blank" rel="noopener noreferrer nofollow" className={styles.findTile}>
                    <b>메루카링</b>
                    <span>일본 메루카리 직구</span>
                    <ChevronRightIcon />
                  </a>
                ) : null}
              </div>
              {/* 어떤 말로 찾는지 보여 줘서, 결과가 엉뚱하면 왜 그런지 알 수 있게 */}
              <dl className={styles.findQuery}>
                {b.nameKo ? (
                  <div>
                    <dt>검색어</dt>
                    <dd>{b.nameKo}</dd>
                  </div>
                ) : null}
                {b.nameJa ? (
                  <div>
                    <dt>일본어</dt>
                    <dd lang="ja">{b.nameJa}</dd>
                  </div>
                ) : null}
              </dl>
              <p className={styles.findNote}>같은 굿즈인지 사진으로 꼭 확인해 주세요.</p>
            </section>
          ) : null}
        </div>
      </article>

      {others.length ? (
        <section className={more.more} aria-labelledby="more-brags">
          <div className={more.moreHead}>
            <h2 id="more-brags" className={more.moreTitle}>
              {isPick ? "다른 추천템" : "다른 굿즈 자랑"}
            </h2>
            <TextButton href={isPick ? "/recommend?show=members" : "/goods"} variant="neutral" size="sm">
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
