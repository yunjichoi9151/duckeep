// 굿즈 자랑·추천템 글 하나 화면(같은 표·같은 모양). 추천템이면 분류·이름·가격을 위에 둔다.
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { Avatar, Carousel, TextButton } from "@otbon/react";
import { formatPrice } from "@duckeep/shared";
import { ExternalIcon } from "@/components/icons";
import { ShareButton } from "@/components/post/share-button";
import { BragCardGrid } from "@/components/brag/brag-card";
import { BragOwnerActions } from "@/components/brag/brag-owner-actions";
import { GoodsFinder } from "@/components/brag/goods-finder";
import { AuthorName } from "@/components/member/author-name";
import { DuckFace } from "@/components/feather/duck-level";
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
      {/* 프로필 사진 오른쪽 아래에 깃털 단계 배지(일정 글쓴이 표시와 같은 자리) */}
      <span className={styles.avatarWrap}>
        <Avatar name={b.author ?? "회원"} src={b.authorAvatar ?? undefined} size="md" isDecorative />
        {b.authorLevel ? (
          <span className={styles.avatarBadge}>
            <DuckFace step={b.authorLevel} size={18} />
          </span>
        ) : null}
      </span>
      <span className={styles.authorText}>
        <AuthorName nickname={b.author ?? "회원"} threads={b.authorThreads} userId={b.authorId} />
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
          {/* 글 묶음(본문·작품 태그·좋아요). 아래 구매처·찾아보기와 선으로 나눈다 */}
          <div className={styles.post}>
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
          {!isPick && b.items?.length ? <GoodsFinder items={b.items} bragId={b.id} authorId={b.authorId} /> : null}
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
