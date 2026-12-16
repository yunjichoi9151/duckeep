import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Badge, Skeleton, Tag, TagGroup } from "@otbon/react";
import { COUPANG_NOTICE, formatPeriod, isCoupangUrl, SCHEDULE_KIND_LABEL } from "@duckeep/shared";
import { PageShell } from "@/components/page-shell";
import {
  GoogleCalendarLink,
  ScheduleActions,
  ScheduleOutLink,
  ScheduleTextLink,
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
  const calendarItem = {
    id: s.id,
    href: s.href,
    title: s.title,
    startsOn: s.startsOn,
    endsOn: s.endsOn,
    location: location ?? s.placeText,
    note: [s.perk && `특전: ${s.perk}`, s.note].filter(Boolean).join("\n"),
  };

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
        </header>

        {/* 파트너스 문구는 운영자가 넣은 쿠팡 링크에만(회원은 제휴 링크를 넣을 수 없다) */}
        {!s.author && s.buyUrl && isCoupangUrl(s.buyUrl) ? (
          <p className={styles.notice}>
            <Badge tone="warning">광고</Badge>
            <span>{COUPANG_NOTICE}</span>
          </p>
        ) : null}

        {/* 핵심 정보는 라벨-값 표 하나로 모은다. 링크는 해당 줄 아래 글자 링크로 */}
        <dl className={styles.facts}>
          <div className={styles.fact}>
            <dt>기간</dt>
            <dd>
              <span className={styles.factMain}>
                {formatPeriod(s.startsOn, s.endsOn)}
                {s.startsAt ? ` · ${s.startsAt}${s.place && s.place.country !== "KR" ? " (현지 시각)" : ""}` : ""}
              </span>
              <GoogleCalendarLink item={calendarItem} />
            </dd>
          </div>

          {s.place || s.placeText || online ? (
            <div className={styles.fact}>
              <dt>장소</dt>
              <dd>
                {s.place ? (
                  <>
                    <span className={styles.factMain}>{s.place.name}</span>
                    {s.place.address ? <span className={styles.factSub}>{s.place.address}</span> : null}
                    <span className={styles.factLinks}>
                      {s.place.naverUrl ? (
                        <ScheduleTextLink href={s.place.naverUrl} scheduleId={s.id} placeId={s.place.id}>
                          네이버지도
                        </ScheduleTextLink>
                      ) : null}
                      {s.place.googleUrl ? (
                        <ScheduleTextLink href={s.place.googleUrl} scheduleId={s.id} placeId={s.place.id}>
                          구글맵
                        </ScheduleTextLink>
                      ) : null}
                    </span>
                  </>
                ) : s.placeText ? (
                  <>
                    <span className={styles.factMain}>{s.placeText}</span>
                    <span className={styles.factSub}>올린 사람이 적은 장소예요. 가기 전에 한 번 더 확인해 주세요.</span>
                  </>
                ) : (
                  <span className={styles.factMain}>온라인</span>
                )}
              </dd>
            </div>
          ) : null}

          {s.perk ? (
            <div className={styles.fact}>
              <dt>특전</dt>
              <dd>
                <span className={styles.factMain}>{s.perk}</span>
              </dd>
            </div>
          ) : null}

          {s.note ? (
            <div className={styles.fact}>
              <dt>참고</dt>
              <dd>
                <span className={styles.factText}>{s.note}</span>
              </dd>
            </div>
          ) : null}

          {s.sourceUrl ? (
            <div className={styles.fact}>
              <dt>공지</dt>
              <dd>
                <ScheduleTextLink href={s.sourceUrl} scheduleId={s.id}>
                  공식 공지 보기
                </ScheduleTextLink>
              </dd>
            </div>
          ) : null}
        </dl>

        {s.buyUrl ? (
          <ScheduleOutLink href={s.buyUrl} scheduleId={s.id} variant="primary">
            구매처 열기
          </ScheduleOutLink>
        ) : null}

        <div className={styles.actions}>
          <LikeButton kind="schedule" id={s.id} path={s.href} />
          <ScheduleActions item={calendarItem} />
        </div>

        {s.tags.length ? (
          <TagGroup label="태그">
            {s.tags.map((t) => (
              <Tag key={t.name} id={t.name} href={`/tag/${encodeURIComponent(t.name)}`}>
                {`#${t.name}`}
              </Tag>
            ))}
          </TagGroup>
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
      </div>
    </article>
  );
}
