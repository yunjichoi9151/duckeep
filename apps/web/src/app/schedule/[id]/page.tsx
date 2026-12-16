import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Badge, Skeleton, Tag, TagGroup } from "@otbon/react";
import { COUPANG_NOTICE, formatPeriod, isCoupangUrl, SCHEDULE_KIND_LABEL } from "@duckeep/shared";
import { PageShell } from "@/components/page-shell";
import {
  ScheduleSaveButton,
  ScheduleOutLink,
  ScheduleStatusBadge,
  ScheduleViewTracker,
} from "@/components/schedule/schedule-actions";
import { AuthorName } from "@/components/member/author-name";
import { ReportButton } from "@/components/member/report-button";
import { ShareButton } from "@/components/post/share-button";
import { PUSH_ENABLED } from "@/lib/push-config";
import { getSchedule, getSchedules } from "@/lib/content";
import { keepNumbers } from "@/lib/text";
import { CardGallery } from "@/components/post/card-gallery";
import { FactList, FactRow, PerkBox } from "@/components/schedule/schedule-facts";
import { CalendarIcon, InfoIcon, LinkIcon, MapPinIcon } from "@/components/icons";
import { describeLink } from "@/lib/link-label";
import { RelatedSchedules } from "@/components/schedule/related-schedules";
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
  const [s, all] = await Promise.all([getSchedule(Number((await params).id)), getSchedules()]);
  if (!s) notFound();
  const online = !s.place && (s.kind === "release" || s.kind === "preorder");
  const location = s.place ? [s.place.name, s.place.address].filter(Boolean).join(", ") : null;
  const saveItem = {
    id: s.id,
    href: s.href,
    title: s.title,
    startsOn: s.startsOn,
    endsOn: s.endsOn,
    location: location ?? s.placeText,
    note: s.note,
  };

  return (
    <>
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
            <div className={styles.titleRow}>
              <h1 className={styles.title}>{keepNumbers(s.title)}</h1>
              {/* 공유는 제목 옆, 신고처럼 드문 행동은 "⋯" 메뉴 안 */}
              <span className={styles.titleTools}>
                <ShareButton title={s.title} path={s.href} iconOnly />
                <ReportButton kind="schedule" id={s.id} path={s.href} asMenu />
              </span>
            </div>
          </header>

          {/* 파트너스 문구는 운영자가 넣은 쿠팡 링크에만(회원은 제휴 링크를 넣을 수 없다) */}
          {!s.author && s.buyUrl && isCoupangUrl(s.buyUrl) ? (
            <p className={styles.notice}>
              <Badge tone="warning">광고</Badge>
              <span>{COUPANG_NOTICE}</span>
            </p>
          ) : null}

          {/* 핵심 정보: 아이콘 칸 + 굵은 첫 줄 + 회색 둘째 줄. 지도·공지는 줄 전체가 링크 */}
          <FactList>
            <FactRow
              icon={<CalendarIcon />}
              emphasis
              main={`${formatPeriod(s.startsOn, s.endsOn)}${s.startsAt ? ` · ${s.startsAt}${s.place && s.place.country !== "KR" ? " (현지 시각)" : ""}` : ""}`}
            />

            {s.place ? (
              <FactRow
                icon={<MapPinIcon />}
                main={s.place.name}
                href={(s.place.country === "KR" ? s.place.naverUrl ?? s.place.googleUrl : s.place.googleUrl ?? s.place.naverUrl) ?? undefined}
                trackAs={{ scheduleId: s.id, placeId: s.place.id }}
              />
            ) : s.placeText ? (
              <FactRow icon={<MapPinIcon />} main={s.placeText} />
            ) : online ? (
              <FactRow icon={<MapPinIcon />} main="온라인" />
            ) : null}


            {s.sourceUrl ? (
              <FactRow icon={<LinkIcon />} main={describeLink(s.sourceUrl).main} href={s.sourceUrl} trackAs={{ scheduleId: s.id }} />
            ) : null}
          </FactList>

          {s.perks.length || s.perkNote ? <PerkBox perks={s.perks} note={s.perkNote} /> : null}

          {s.note ? (
            <p className={styles.noteBox}>
              <span className={styles.noteIcon} aria-hidden="true">
                <InfoIcon />
              </span>
              <span>{s.note}</span>
            </p>
          ) : null}

          {s.buyUrl ? (
            <ScheduleOutLink href={s.buyUrl} scheduleId={s.id} variant="primary">
              구매처 열기
            </ScheduleOutLink>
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

          {/* 회원이 올린 일정만 올린 사람을 밝힌다(운영자가 정리한 일정은 따로 적지 않는다) */}
          {s.author ? (
            <p className={styles.byline}>
              <span>
                <AuthorName nickname={s.author.nickname} threads={s.author.threads} /> 님이 올린 일정
              </span>
            </p>
          ) : null}

          <div className={styles.saveBar}>
            <ScheduleSaveButton item={saveItem} withAlert={PUSH_ENABLED} />
          </div>
        </div>
      </article>
      <RelatedSchedules currentId={s.id} tags={s.tags} schedules={all} />
    </>
  );
}

