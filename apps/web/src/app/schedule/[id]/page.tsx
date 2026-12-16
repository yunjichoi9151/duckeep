import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Badge, Skeleton, Tag, TagGroup, TextButton } from "@otbon/react";
import { COUPANG_NOTICE, formatPeriod, isCoupangUrl, SCHEDULE_KIND_LABEL } from "@duckeep/shared";
import { PageShell } from "@/components/page-shell";
import { ChevronRightIcon } from "@/components/icons";
import {
  ScheduleActions,
  ScheduleOutLink,
  ScheduleStatusBadge,
  ScheduleViewTracker,
} from "@/components/schedule/schedule-actions";
import { AuthorName } from "@/components/member/author-name";
import { LikeButton } from "@/components/member/like-button";
import { ReportButton } from "@/components/member/report-button";
import { getSchedule, getSchedules } from "@/lib/content";
import { keepNumbers } from "@/lib/text";
import { CardGallery } from "@/components/post/card-gallery";
import styles from "../page.module.css";

type Params = { id: string };

export async function generateStaticParams(): Promise<Params[]> {
  const list = await getSchedules();
  // 미리 만들 일정이 없을 때도 빌드가 되도록 자리 하나는 둔다(없는 일정은 404)
  return list.length ? list.slice(-50).map((s) => ({ id: String(s.id) })) : [{ id: "0" }];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const s = await getSchedule(Number((await params).id));
  if (!s) return {};
  const where = s.place?.name ?? (s.kind === "release" || s.kind === "preorder" ? "온라인" : "");
  return {
    title: s.title,
    description: `${SCHEDULE_KIND_LABEL[s.kind]} · ${formatPeriod(s.startsOn, s.endsOn)}${where ? ` · ${where}` : ""}. ${s.note}`.slice(0, 150),
    alternates: { canonical: s.href },
    openGraph: s.coverUrl ? { images: [s.coverUrl] } : undefined,
  };
}

// 일정 하나(예: /schedule/12). 홈·일정 목록·최애 페이지에서 온다. 공유하기 좋은 주소.
export default function ScheduleDetailPage({ params }: { params: Promise<Params> }) {
  return (
    <PageShell width="wide">
      <Suspense fallback={<Skeleton lines={5} />}>
        <ScheduleDetail params={params} />
      </Suspense>
    </PageShell>
  );
}

async function ScheduleDetail({ params }: { params: Promise<Params> }) {
  const s = await getSchedule(Number((await params).id));
  if (!s) notFound();
  const online = !s.place && (s.kind === "release" || s.kind === "preorder");
  const location = s.place ? [s.place.name, s.place.address].filter(Boolean).join(", ") : null;

  return (
    <article className={`${styles.detailLayout} ${s.imageUrls.length ? "" : styles.detailNoMedia}`}>
      <ScheduleViewTracker id={s.id} />
      {/* 넓은 화면에서는 이미지(왼쪽) 옆에 정보(오른쪽) */}
      {s.imageUrls.length > 1 ? (
        <div className={styles.detailMedia}>
          <CardGallery urls={s.imageUrls} title={s.title} />
        </div>
      ) : s.imageUrls[0] ? (
        <div className={styles.detailMedia}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.imageUrls[0]} alt="" className={styles.cover} />
        </div>
      ) : null}

      <div className={styles.detail}>

      <header className={styles.head}>
        <p className={styles.meta}>
          <Badge tone="accent">{SCHEDULE_KIND_LABEL[s.kind]}</Badge>
          <ScheduleStatusBadge startsOn={s.startsOn} endsOn={s.endsOn} />
        </p>
        <h1 className={styles.title}>{keepNumbers(s.title)}</h1>
        <p className={styles.when}>
          {formatPeriod(s.startsOn, s.endsOn)}
          {s.startsAt ? ` · ${s.startsAt}${s.place && s.place.country !== "KR" ? " (현지 시각)" : ""}` : ""}
        </p>
      </header>

      {/* 파트너스 문구는 운영자가 넣은 쿠팡 링크에만(회원은 제휴 링크를 넣을 수 없다) */}
      {!s.author && s.buyUrl && isCoupangUrl(s.buyUrl) ? (
        <p className={styles.notice}>
          <Badge tone="warning">광고</Badge>
          <span>{COUPANG_NOTICE}</span>
        </p>
      ) : null}

      {s.tags.length ? (
        <TagGroup label="태그">
          {s.tags.map((t) => (
            <Tag key={t.name} id={t.name} href={`/tag/${encodeURIComponent(t.name)}`}>
              {`#${t.name}`}
            </Tag>
          ))}
        </TagGroup>
      ) : null}

      <div className={styles.actions}>
        <LikeButton kind="schedule" id={s.id} path={s.href} />
        <ScheduleActions
          item={{ id: s.id, href: s.href, title: s.title, startsOn: s.startsOn, endsOn: s.endsOn, location: location ?? s.placeText, note: s.note }}
        />
      </div>

      {s.note ? <p className={styles.note}>{s.note}</p> : null}

      {s.place ? (
        <section className={styles.box} aria-label="장소">
          <h2 className={styles.boxTitle}>{s.place.name}</h2>
          {s.place.address ? <p className={styles.sub}>{s.place.address}</p> : null}
          <div className={styles.actions}>
            {s.place.naverUrl ? (
              <ScheduleOutLink href={s.place.naverUrl} scheduleId={s.id} placeId={s.place.id}>
                네이버지도로 길찾기
              </ScheduleOutLink>
            ) : null}
            {s.place.googleUrl ? (
              <ScheduleOutLink href={s.place.googleUrl} scheduleId={s.id} placeId={s.place.id}>
                구글맵으로 길찾기
              </ScheduleOutLink>
            ) : null}
            <TextButton href="/map" size="sm" variant="neutral">
              지도에서 보기
            </TextButton>
          </div>
        </section>
      ) : s.placeText ? (
        <section className={styles.box} aria-label="장소">
          <h2 className={styles.boxTitle}>{s.placeText}</h2>
          <p className={styles.sub}>올린 사람이 적은 장소예요. 가기 전에 출처에서 한 번 더 확인해 주세요.</p>
        </section>
      ) : online ? (
        <p className={styles.sub}>온라인 일정이에요. 장소 없이 구매처에서 진행해요.</p>
      ) : null}

      {s.buyUrl || s.sourceUrl ? (
        <div className={styles.actions}>
          {s.buyUrl ? (
            <ScheduleOutLink href={s.buyUrl} scheduleId={s.id} variant="primary">
              구매처 열기
            </ScheduleOutLink>
          ) : null}
          {s.sourceUrl ? (
            <ScheduleOutLink href={s.sourceUrl} scheduleId={s.id} variant="neutral">
              공식 공지 보기
            </ScheduleOutLink>
          ) : null}
        </div>
      ) : null}

      {s.post ? (
        <section className={styles.box} aria-label="소개한 게시물">
          <p className={styles.sub}>덕킵에서 소개한 글</p>
          <TextButton href={s.post.href} iconEnd={<ChevronRightIcon />}>
            {s.post.title}
          </TextButton>
        </section>
      ) : null}

      <footer className={styles.byline}>
        {s.author ? (
          <span>
            <AuthorName nickname={s.author.nickname} threads={s.author.threads} /> 님이 올린 일정
          </span>
        ) : (
          <span>덕킵이 정리한 일정</span>
        )}
        <ReportButton kind="schedule" id={s.id} path={s.href} />
      </footer>

      <TextButton href="/schedule" variant="neutral" size="sm">
        다른 일정 보기
      </TextButton>
      </div>
    </article>
  );
}
