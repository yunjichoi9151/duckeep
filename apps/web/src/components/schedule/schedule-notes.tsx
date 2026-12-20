"use client";

// 일정 화면 아래의 실시간 소식·후기(행사는 다녀온 후기, 판매는 구매 후기, 애니는 관람 후기).
// 실시간 소식: 열린 동안만 남긴다. 위에 "지금 상황"(최근 2시간 상태별 개수), 아래 오늘 소식 3개. 전체는 아래에서 올라오는 창.
// 다녀온 후기: 시작한 뒤부터 남긴다. 최근 10개를 옆으로 넘기는 카드로, 전체는 /schedule/[id]/reviews.
// 늘 새로 읽어야 하므로 캐시된 일정 화면과 따로, 화면이 열릴 때 서버에서 읽어 온다.
import { reviewLabel } from "./review-label";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BottomSheet, TextButton } from "@otbon/react";
import { scheduleStatus } from "@duckeep/shared";
import { loadScheduleNotes } from "@/app/schedule/note-actions";
import { PlusIcon } from "@/components/icons";
import { useMember } from "@/components/member/use-member";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import { NOTE_STATES, SUMMARY_HOURS, type NoteState, type ScheduleNote } from "@/lib/schedule-notes";
import { useSeoulToday } from "@/lib/use-seoul-today";
import { DragRow, LiveComposer, LiveItem, ReviewCard, ReviewComposer, ReviewDetail } from "./note-parts";
import { LiveSheet } from "./live-sheet";
import styles from "./schedule-notes.module.css";

type Notes = { live: ScheduleNote[]; liveEarlier: number; reviews: ScheduleNote[]; reviewTotal: number };

function nowMs() {
  return Date.now();
}

export function ScheduleNotes({ scheduleId, startsOn, endsOn, kind }: { scheduleId: number; startsOn: string; endsOn: string | null; kind?: string | null }) {
  const reviewTitle = reviewLabel(kind);
  const today = useSeoulToday();
  const { userId } = useMember();
  const [notes, setNotes] = useState<Notes | null>(null);
  const [now, setNow] = useState(0);
  const [composing, setComposing] = useState<"live" | "review" | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [opened, setOpened] = useState<ScheduleNote | null>(null);

  const reload = useCallback(async () => {
    const next = await loadScheduleNotes(scheduleId).catch(() => ({ live: [], liveEarlier: 0, reviews: [], reviewTotal: 0 }));
    setNotes(next);
    setNow(nowMs());
  }, [scheduleId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 화면이 열릴 때 한 번 서버에서 읽어 온다
    void reload();
  }, [reload]);

  if (!today || !MEMBERS_ENABLED) return null;
  const state = scheduleStatus(startsOn, endsOn, today).state;
  if (state === "upcoming") return null;
  const ongoing = state === "ongoing";
  const loginHref = `/login?next=${encodeURIComponent(`/schedule/${scheduleId}`)}`;
  const refresh = () => void reload();

  const live = notes?.live ?? [];
  const reviews = notes?.reviews ?? [];
  const reviewTotal = notes?.reviewTotal ?? 0;
  const liveEarlier = notes?.liveEarlier ?? 0;
  // 지금 상황: 최근 2시간 소식을 상태별로 센다
  const recent = live.filter((n) => now - new Date(n.createdAt).getTime() < SUMMARY_HOURS * 3600_000);
  const counts = (Object.keys(NOTE_STATES) as NoteState[])
    .map((k) => ({ k, n: recent.filter((x) => x.state === k).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
  const showLiveSection = ongoing || live.length > 0 || liveEarlier > 0;

  return (
    <div className={styles.wrap}>
      {showLiveSection ? (
        <section className={styles.section} aria-labelledby="live-title">
          <div className={styles.head}>
            <h2 id="live-title" className={styles.title}>
              {ongoing ? <span className={styles.liveDot} aria-hidden="true" /> : null}
              실시간 소식
            </h2>
            {live.length ? <span className={styles.sub}>오늘 {live.length}</span> : null}
            {ongoing ? (
              <span className={styles.headAction}>
                {userId ? (
                  composing === "live" ? null : (
                    <TextButton size="sm" iconStart={<PlusIcon />} onPress={() => setComposing("live")}>
                      알려 주기
                    </TextButton>
                  )
                ) : (
                  <TextButton size="sm" href={loginHref}>
                    로그인하고 알려 주기
                  </TextButton>
                )}
              </span>
            ) : null}
          </div>

          {composing === "live" && userId ? (
            <LiveComposer
              scheduleId={scheduleId}
              onCancel={() => setComposing(null)}
              onDone={async () => {
                setComposing(null);
                await reload();
              }}
            />
          ) : null}

          {counts.length ? (
            <div className={styles.now}>
              <span className={styles.nowLabel}>지금 상황 · 최근 {SUMMARY_HOURS}시간</span>
              <ul className={styles.summary}>
                {counts.map(({ k, n }) => (
                  <li key={k}>
                    {NOTE_STATES[k]} <b>{n}</b>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {live.length ? (
            <ul className={styles.feed}>
              {live.slice(0, 3).map((n) => (
                <LiveItem key={n.id} note={n} now={now} scheduleId={scheduleId} onRemoved={refresh} />
              ))}
            </ul>
          ) : notes ? (
            <p className={styles.empty}>오늘 올라온 소식이 없어요.</p>
          ) : null}

          {live.length > 3 || liveEarlier > 0 ? (
            <button type="button" className={styles.moreButton} onClick={() => setSheetOpen(true)}>
              {live.length > 3 ? `오늘 소식 ${live.length}개 모두 보기` : `지난 소식 ${liveEarlier}개 보기`}
            </button>
          ) : null}
          <LiveSheet scheduleId={scheduleId} isOpen={sheetOpen} onOpenChange={setSheetOpen} onChanged={refresh} />
        </section>
      ) : null}

      <section className={styles.section} aria-labelledby="review-title">
        <div className={styles.head}>
          <h2 id="review-title" className={styles.title}>
            {reviewTitle}
          </h2>
          {reviewTotal ? <span className={styles.sub}>{reviewTotal}</span> : null}
          <span className={styles.headAction}>
            {userId ? (
              composing === "review" ? null : (
                <TextButton size="sm" iconStart={<PlusIcon />} onPress={() => setComposing("review")}>
                  후기 쓰기
                </TextButton>
              )
            ) : (
              <TextButton size="sm" href={loginHref}>
                로그인하고 후기 쓰기
              </TextButton>
            )}
          </span>
        </div>

        {composing === "review" && userId ? (
          <ReviewComposer
            scheduleId={scheduleId}
            ownerId={userId}
            onCancel={() => setComposing(null)}
            onDone={async () => {
              setComposing(null);
              await reload();
            }}
          />
        ) : null}

        {reviews.length ? (
          <DragRow>
            {reviews.map((n) => (
              <ReviewCard key={n.id} note={n} now={now} scheduleId={scheduleId} onRemoved={refresh} onOpen={() => setOpened(n)} />
            ))}
          </DragRow>
        ) : notes && composing !== "review" ? (
          <p className={styles.empty}>아직 후기가 없어요.</p>
        ) : null}
        {reviewTotal > reviews.length || reviewTotal > 3 ? (
          <Link href={`/schedule/${scheduleId}/reviews`} className={styles.moreButton}>
            후기 {reviewTotal}개 모두 보기
          </Link>
        ) : null}
        <BottomSheet isOpen={!!opened} onOpenChange={(v) => !v && setOpened(null)} title={reviewTitle} showClose>
          {opened ? <ReviewDetail note={opened} now={now} /> : null}
        </BottomSheet>
      </section>
    </div>
  );
}
