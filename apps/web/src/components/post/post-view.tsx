// 게시물 화면 본문. 방문자 게시물 페이지와 관리자 미리보기가 같은 것을 쓴다.
import Link from "next/link";
import { Badge, TextButton } from "@otbon/react";
import { COUPANG_NOTICE, formatDay, formatPrice, toSeoulDate } from "@duckeep/shared";
import type { ItemView, PostDetail } from "@/lib/post";
import { ChevronRightIcon, ExternalIcon, MapPinIcon } from "@/components/icons";
import { CardGallery } from "./card-gallery";
import { CopyChip } from "./copy-chip";
import { PriceAge } from "./price-age";
import { OutLink } from "./out-link";
import { SaveButton } from "./save-button";
import { ShareButton } from "./share-button";
import { PeriodBadge } from "./period-badge";
import styles from "./post-view.module.css";
import { keepNumbers } from "@/lib/text";

type Props = {
  post: PostDetail;
  /** 사이트 정보의 제휴 안내 문구(쿠팡 말고 다른 제휴 링크에 쓴다) */
  affiliateNotice: string;
  /** 미리보기면 링크를 눌러도 클릭 수를 세지 않는다 */
  isPreview?: boolean;
};

export function PostView({ post, affiliateNotice, isPreview = false }: Props) {

  return (
    <article className={styles.post}>
      <div className={styles.media}>
      {post.cardUrls.length > 1 ? (
        <CardGallery urls={post.cardUrls} title={post.title} />
      ) : post.cardUrls[0] ?? post.coverUrl ? (
        // 이미지가 한 장뿐이거나 대표 사진만 있을 때. 자르지 않고 원래 비율 그대로 보여 준다
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.cardUrls[0] ?? post.coverUrl ?? ""} alt="" className={styles.cover} />
      ) : null}
      </div>

      {/* 넓은 화면에서는 사진(왼쪽) 옆 오른쪽 칸 */}
      <div className={styles.info}>
      <header className={styles.header}>
        <p className={styles.meta}>
          <Link href={post.seriesHref} className={styles.seriesLink}>
            {post.label ?? post.seriesName}
          </Link>
          {post.publishedAt ? <span>{formatDay(toSeoulDate(post.publishedAt), true)}</span> : null}
        </p>
        <h1 className={styles.title}>{keepNumbers(post.title)}</h1>
      </header>

      {/* 광고 안내. 제목 바로 아래, 접거나 흐리게 하지 않는다(공정위 지침). 해당하는 문구만 붙인다 */}
      {post.hasCoupang || post.hasOtherAffiliate || post.hasSponsored ? (
        <aside className={styles.notice} aria-label="광고 안내">
          <Badge tone="warning">{post.hasSponsored ? "광고·협찬" : "광고"}</Badge>
          <div className={styles.noticeText}>
            {post.hasCoupang ? <p>{COUPANG_NOTICE}</p> : null}
            {post.hasOtherAffiliate && affiliateNotice ? <p>{affiliateNotice}</p> : null}
            {post.hasSponsored ? <p>이 게시물에는 협찬받은 상품이 있어요.</p> : null}
          </div>
        </aside>
      ) : null}

      {post.summary ? <p className={styles.summary}>{post.summary}</p> : null}

      {/* 태그는 글자 링크로. 아래 찜·공유 버튼과 모양이 겹치지 않게 한다 */}
      {post.tags.length ? (
        <p className={styles.tagLinks}>
          {post.tags.map((t) => (
            <Link key={t.id} href={`/tag/${encodeURIComponent(t.name)}`}>
              #{t.name}
            </Link>
          ))}
        </p>
      ) : null}

      <div className={styles.actions}>
        {isPreview ? null : (
          <SaveButton post={{ id: post.id, href: post.href, title: post.title, label: post.seriesName, thumbUrl: post.thumbUrl }} />
        )}
        <ShareButton title={post.title} path={post.href} />
      </div>

      {post.items.length ? (
        <h2 className={styles.itemsTitle}>{itemsHeading(post.items)}</h2>
      ) : null}
      {post.items.length ? (
        <ul className={styles.items} aria-label="소개한 것">
          {post.items.map((item) => (
            <li key={item.id}>
              <ItemBlock item={item} link={{ postId: post.id, isPreview }} postTitle={post.title} />
            </li>
          ))}
        </ul>
      ) : null}

      <p className={styles.footnote}>
        정보가 바뀌었거나 틀렸다면{" "}
        <TextButton href={`/contact?page=${encodeURIComponent(post.href)}`} isInline variant="neutral">
          알려 주세요
        </TextButton>
        .
      </p>
      </div>
    </article>
  );
}

type LinkContext = { postId: number; isPreview: boolean };

/** 굿즈만 있으면 살 곳이 하나라도 있을 때 "살 수 있는 곳", 아니면 "소개한 굿즈" */
function itemsHeading(items: ItemView[]): string {
  if (!items.every((i) => i.kind === "product")) return "소개한 것";
  return items.some((i) => i.url && i.status === "active") ? "살 수 있는 곳" : "소개한 굿즈";
}

const sameText = (a: string, b: string) => a.replace(/\s+/g, "") === b.replace(/\s+/g, "");

function ItemBlock({ item, link, postTitle }: { item: ItemView; link: LinkContext; postTitle: string }) {
  switch (item.kind) {
    case "product":
      return (
        <>
          <ProductItem item={item} link={link} postTitle={postTitle} />
          <CopyList texts={item.copyTexts} />
        </>
      );
    case "link":
      return <LinkItem item={item} link={link} />;
    case "info":
      return <InfoItem item={item} />;
    case "place":
      return <PlaceItem item={item} />;
  }
}

/** 복사용 문구(일본어 검색어 등). 정보 아이템 안, 또는 굿즈 상자 바로 아래에 둔다.
 *  굿즈 상자는 통째로 링크라서 그 밖에 둬야 눌러도 판매처로 넘어가지 않는다 */
function CopyList({ texts }: { texts: string[] }) {
  if (!texts.length) return null;
  return (
    <div className={styles.copyList}>
      <span className={styles.sub}>눌러서 복사</span>
      {texts.map((t) => (
        <CopyChip key={t} text={t} />
      ))}
    </div>
  );
}

function ItemBadges({ item }: { item: ItemView }) {
  const badges = [];
  if (item.disclosure === "affiliate") badges.push(<Badge key="d">제휴</Badge>);
  if (item.disclosure === "sponsored") badges.push(<Badge key="d">협찬</Badge>);
  if (item.status === "sold_out") badges.push(<Badge key="s" tone="danger">품절</Badge>);
  if (item.status === "ended") badges.push(<Badge key="s" tone="danger">판매 종료</Badge>);
  return badges.length ? <span className={styles.badges}>{badges}</span> : null;
}

/** 링크가 있으면 바깥 링크로, 없으면 그냥 상자로 */
function ItemBox({ item, link, className, children }: { item: ItemView; link: LinkContext; className: string; children: React.ReactNode }) {
  if (!item.url) return <div className={className}>{children}</div>;
  return (
    <OutLink
      href={item.url}
      postId={link.postId}
      itemId={item.id}
      isSponsored={item.disclosure !== "none"}
      isPreview={link.isPreview}
      className={`${className} ${styles.pressable}`}
    >
      {children}
    </OutLink>
  );
}

function ProductItem({ item, link, postTitle }: { item: ItemView; link: LinkContext; postTitle: string }) {
  const price = formatPrice(item.price, item.currency);
  const checked = formatDay(item.priceCheckedOn);
  const inactive = item.status !== "active";
  // 게시물 제목과 같은 이름은 한 번 더 쓰지 않는다
  const showTitle = item.title && !sameText(item.title, postTitle);
  return (
    <ItemBox item={item} link={link} className={`${styles.product} ${inactive ? styles.inactive : ""}`}>
      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.imageUrl} alt="" className={styles.thumb} loading="lazy" />
      ) : (
        <span className={styles.thumbEmpty} aria-hidden="true" />
      )}
      <span className={styles.productBody}>
        {item.seller ? <span className={styles.seller}>{item.seller}</span> : null}
        {showTitle ? <span className={styles.productTitle}>{item.title}</span> : null}
        {price ? <span className={styles.price}>{price}</span> : null}
        {/* 가격 기준일·오래된 가격·품절 같은 꼬리표는 한 줄에 모은다 */}
        {checked || item.disclosure !== "none" || inactive ? (
          <span className={styles.productMeta}>
            {price && checked ? <span>{checked} 기준</span> : null}
            {price && !inactive ? <PriceAge checkedOn={item.priceCheckedOn} /> : null}
            <ItemBadges item={item} />
          </span>
        ) : null}
        {item.note ? <span className={`${styles.note} ${styles.productNote}`}>{item.note}</span> : null}
      </span>
    </ItemBox>
  );
}

function LinkItem({ item, link }: { item: ItemView; link: LinkContext }) {
  const site = item.seller || (item.url ? hostOf(item.url) : null);
  return (
    <ItemBox item={item} link={link} className={styles.link}>
      <span className={styles.linkBody}>
        <span className={styles.itemTitle}>{item.title}</span>
        {site ? <span className={styles.sub}>{site}</span> : null}
        {item.note ? <span className={styles.note}>{item.note}</span> : null}
        <ItemBadges item={item} />
      </span>
      {item.url ? (
        <span className={styles.chevron}>
          <ChevronRightIcon />
        </span>
      ) : null}
    </ItemBox>
  );
}

function InfoItem({ item }: { item: ItemView }) {
  return (
    <section className={styles.info} aria-label={item.title}>
      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.imageUrl} alt="" className={styles.infoImage} loading="lazy" />
      ) : null}
      <h2 className={styles.infoTitle}>{item.title}</h2>
      {item.body ? <p className={styles.infoBody}>{item.body}</p> : null}
      <CopyList texts={item.copyTexts} />
      {item.note ? <p className={styles.note}>{item.note}</p> : null}
    </section>
  );
}

function PlaceItem({ item }: { item: ItemView }) {
  const place = item.place;
  if (!place) return null;
  const period =
    place.startsOn || place.endsOn
      ? `${formatDay(place.startsOn) ?? ""} ~ ${formatDay(place.endsOn) ?? ""}`.trim()
      : null;
  return (
    <section className={styles.place} aria-label={place.name}>
      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.imageUrl} alt="" className={styles.infoImage} loading="lazy" />
      ) : null}
      <h2 className={styles.infoTitle}>
        <span className={styles.pin}>
          <MapPinIcon />
        </span>
        {item.title || place.name}
      </h2>
      {place.address ? <p className={styles.sub}>{place.address}</p> : null}
      {period ? (
        <p className={`${styles.sub} ${styles.period}`}>
          <span>{period}</span>
          <PeriodBadge startsOn={place.startsOn} endsOn={place.endsOn} />
        </p>
      ) : null}
      {item.note ? <p className={styles.note}>{item.note}</p> : null}
      <div className={styles.actions}>
        {place.naverUrl ? (
          <TextButton href={place.naverUrl} isExternal size="sm" iconEnd={<ExternalIcon />}>
            네이버지도
          </TextButton>
        ) : null}
        {place.googleUrl ? (
          <TextButton href={place.googleUrl} isExternal size="sm" iconEnd={<ExternalIcon />}>
            구글맵
          </TextButton>
        ) : null}
      </div>
    </section>
  );
}

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}
