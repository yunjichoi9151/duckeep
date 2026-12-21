import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Skeleton } from "@otbon/react";
import { formatPeriod, SCHEDULE_KIND_LABEL } from "@duckeep/shared";
import { PageShell } from "@/components/page-shell";
import { ScheduleSaveButton, ScheduleViewTracker } from "@/components/schedule/schedule-actions";
import { AuthorName } from "@/components/member/author-name";
import { ScheduleOwnerActions } from "@/components/schedule/schedule-owner-actions";
import { ShareButton } from "@/components/post/share-button";
import { PUSH_ENABLED } from "@/lib/push-config";
import { getSchedule, getSchedules } from "@/lib/content";
import { keepNumbers } from "@/lib/text";
import { CardGallery } from "@/components/post/card-gallery";
import { FactList, FactRow, PerkBox } from "@/components/schedule/schedule-facts";
import { PeriodText } from "@/components/schedule/period-text";
import { BagIcon, CalendarIcon, InfoIcon, LinkIcon, MapPinIcon, TicketIcon } from "@/components/icons";
import { describeLink } from "@/lib/link-label";
import { ScheduleBadges } from "@/components/schedule/schedule-badges";
import { RelatedSchedules } from "@/components/schedule/related-schedules";
import { ScheduleNotes } from "@/components/schedule/schedule-notes";
import { threadsProfileUrl } from "@/lib/threads";
import styles from "../page.module.css";

type Params = { id: string };

export async function generateStaticParams(): Promise<Params[]> {
  const list = await getSchedules();
  // 목록에 있는 일정(지난 90일 이후, 최대 500개)은 모두 미리 만든다. 미리 안 만든 일정은 처음 열 때 빈 화면(뼈대)이 1~2초 보인다.
  // 미리 만들 일정이 없을 때도 빌드가 되도록 자리 하나는 둔다(없는 일정은 404)
  return list.length ? list.map((s) => ({ id: String(s.id) })) : [{ id: "0" }];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const s = await getSchedule(Number((await params).id));
  if (!s) return {};
  const where = s.place?.name ?? s.placeText ?? (s.kind === "release" || s.kind === "preorder" ? "온라인" : "");
  return {
    title: s.title,
    description: `${SCHEDULE_KIND_LABEL[s.kind]} · ${formatPeriod(s.startsOn, s.endsOn, s.monthOnly)}${where ? ` · ${where}` : ""}. ${s.note}`.slice(0, 150),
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
  const credit = s.reporter ?? s.author; // 제보자가 있으면 제보자, 없으면 올린 회원
  const online = !s.place && !s.placeText && (s.kind === "release" || s.kind === "preorder");
  const location = s.place ? [s.place.name, s.place.address].filter(Boolean).join(", ") : null;
  const saveItem = {
    id: s.id,
    href: s.href,
    title: s.title,
    startsOn: s.startsOn,
    endsOn: s.endsOn,
    startsAt: s.startsAt,
    monthOnly: s.monthOnly,
    kind: s.kind,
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
            {s.imageCredit ? <p className={styles.imageCredit}>사진: {s.imageCredit}</p> : null}
          </div>
        ) : s.imageUrls[0] ? (
          <div className={styles.detailMedia}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.imageUrls[0]} alt="" className={styles.cover} />
            {s.imageCredit ? <p className={styles.imageCredit}>사진: {s.imageCredit}</p> : null}
          </div>
        ) : null}

        <div className={styles.detail}>
          <header className={styles.head}>
            <p className={styles.meta}>
              {/* 목록·홈과 같은 배지 하나(마감 D-n / 오픈 D-n). 종류 글자(행사 등)는 두지 않는다 */}
              <ScheduleBadges startsOn={s.startsOn} endsOn={s.endsOn} kind={s.kind} monthOnly={s.monthOnly} />
            </p>
            <div className={styles.titleRow}>
              <h1 className={styles.title}>{keepNumbers(s.title)}</h1>
              {/* 공유는 제목 옆, 수정·삭제(내 일정)나 신고처럼 드문 행동은 "⋯" 메뉴 안 */}
              <span className={styles.titleTools}>
                <ShareButton title={s.title} path={s.href} iconOnly />
                <ScheduleOwnerActions id={s.id} authorId={s.author?.id ?? null} title={s.title} path={s.href} />
              </span>
            </div>
            {/* 회원이 올린 일정만 올린 사람을 밝힌다(운영자가 정리한 일정은 따로 적지 않는다). 믿을지 판단하도록 제목 바로 아래.
                운영자가 제보받아 올린 일정은 제보자(그 스레드 아이디로 인증한 회원)를 대신 밝힌다 */}
            {!s.reporter && s.reporterHandle ? (
              <p className={styles.byline}>
                <a href={threadsProfileUrl(s.reporterHandle)} target="_blank" rel="noopener noreferrer">
                  @{s.reporterHandle}
                </a>
                <span>님이 제보해 준 일정</span>
              </p>
            ) : credit ? (
              <p className={styles.byline}>
                <AuthorName nickname={credit.nickname} threads={credit.threads} avatar={credit.avatar} userId={credit.id} levelStep={credit.levelStep} />
                <span>{s.reporter ? "님이 제보해 준 일정" : "님이 알려 준 일정"}</span>
              </p>
            ) : null}
          </header>

          {/* 핵심 정보: 아이콘 칸 + 굵은 첫 줄 + 회색 둘째 줄. 지도·공지는 줄 전체가 링크 */}
          <FactList>
            <FactRow
              icon={<CalendarIcon />}
              emphasis
              main={
                <PeriodText
                  startsOn={s.startsOn}
                  endsOn={s.endsOn}
                  startsAt={s.startsAt}
                  monthOnly={s.monthOnly}
                  suffix={s.startsAt && s.place && s.place.country !== "KR" ? " (현지 시각)" : ""}
                />
              }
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


            {/* 예매·구매 링크: 현장 행사는 예매하거나 굿즈를 사는 곳, 발매·예약 판매는 사는 곳 */}
            {s.buyUrl ? (
              <FactRow
                icon={online || s.kind === "release" || s.kind === "preorder" ? <BagIcon /> : <TicketIcon />}
                main={s.kind === "release" || s.kind === "preorder" ? "구매처" : "예매·구매처"}
                sub={describeLink(s.buyUrl).main}
                href={s.buyUrl}
                trackAs={{ scheduleId: s.id }}
              />
            ) : null}

            {s.sourceUrl ? (
              <FactRow icon={<LinkIcon />} main={describeLink(s.sourceUrl).main} sub="출처" href={s.sourceUrl} trackAs={{ scheduleId: s.id }} />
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

          {s.tags.length ? (
            <p className={styles.tagLinks}>
              {s.tags.map((t) => (
                <Link key={t.name} href={`/tag/${encodeURIComponent(t.name)}`}>{`#${t.name}`}</Link>
              ))}
            </p>
          ) : null}

          <div className={styles.saveBar}>
            <ScheduleSaveButton item={saveItem} withAlert={PUSH_ENABLED} />
          </div>

          <ScheduleNotes scheduleId={s.id} startsOn={s.startsOn} endsOn={s.endsOn} kind={s.kind} />
        </div>
      </article>
      <RelatedSchedules currentId={s.id} tags={s.tags} schedules={all} />
    </>
  );
}

