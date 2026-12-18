"use client";

// 일정 화면 아래의 현장 소식·다녀온 후기.
// 현장 소식: 열린 동안만 남길 수 있고, 최근 몇 시간 것만 보인다(줄·품절·특전 소진 같은 지금 상황).
// 다녀온 후기: 시작한 뒤부터 남길 수 있고, 글 한 줄이나 사진 몇 장.
// 늘 새로 읽어야 하므로 캐시된 일정 화면과 따로, 화면이 열릴 때 서버에서 읽어 온다.
import { useCallback, useEffect, useRef, useState } from "react";
import { useDragScroll } from "@/lib/use-drag-scroll";
import { Button, TextArea, TextButton, TextField, toast } from "@otbon/react";
import { scheduleStatus } from "@duckeep/shared";
import { addScheduleNote, deleteScheduleNote, loadScheduleNotes } from "@/app/schedule/note-actions";
import { AuthorName } from "@/components/member/author-name";
import { ReportButton } from "@/components/member/report-button";
import { PlusIcon } from "@/components/icons";
import { useMember } from "@/components/member/use-member";
import { usePhotoUploads } from "@/components/form/use-photo-uploads";
import { PhotoField } from "@/components/form/photo-field";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import { LIVE_HOURS, NOTE_STATES, REVIEW_PHOTOS, timeAgo, type NoteState, type ScheduleNote } from "@/lib/schedule-notes";
import { useSeoulToday } from "@/lib/use-seoul-today";
import styles from "./schedule-notes.module.css";

type Notes = { live: ScheduleNote[]; reviews: ScheduleNote[] };

function nowMs() {
  return Date.now();
}

export function ScheduleNotes({ scheduleId, startsOn, endsOn }: { scheduleId: number; startsOn: string; endsOn: string | null }) {
  const today = useSeoulToday();
  const { userId } = useMember();
  const [notes, setNotes] = useState<Notes | null>(null);
  const [now, setNow] = useState(0);
  const [composing, setComposing] = useState<"live" | "review" | null>(null);
  const [showAllLive, setShowAllLive] = useState(false);

  const reload = useCallback(async () => {
    const next = await loadScheduleNotes(scheduleId).catch(() => ({ live: [], reviews: [] }));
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

  async function remove(id: number) {
    const res = await deleteScheduleNote(id);
    toast.show({ message: res.ok ? "지웠어요" : res.message, icon: res.ok ? "success" : "error" });
    if (res.ok) await reload();
  }

  const tools = (n: ScheduleNote) =>
    n.mine ? (
      <TextButton size="sm" variant="neutral" onPress={() => remove(n.id)}>
        지우기
      </TextButton>
    ) : (
      <ReportButton kind="note" id={n.id} path={`/schedule/${scheduleId}`} asMenu />
    );

  const live = notes?.live ?? [];
  const reviews = notes?.reviews ?? [];
  // 최근 소식을 상태별로 세어 한 줄 요약(예: 줄 길어요 3 · 품절 있어요 1)
  const counts = (Object.keys(NOTE_STATES) as NoteState[])
    .map((k) => ({ k, n: live.filter((x) => x.state === k).length }))
    .filter((x) => x.n > 0);
  const shownLive = showAllLive ? live : live.slice(0, 3);

  return (
    <div className={styles.wrap}>
      {ongoing ? (
        <section className={styles.section} aria-labelledby="live-title">
          <div className={styles.head}>
            <h2 id="live-title" className={styles.title}>
              <span className={styles.liveDot} aria-hidden="true" />
              현장 소식
            </h2>
            <span className={styles.sub}>최근 {LIVE_HOURS}시간</span>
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
            <ul className={styles.summary} aria-label="최근 현장 상황">
              {counts.map(({ k, n }) => (
                <li key={k}>
                  {NOTE_STATES[k]} <b>{n}</b>
                </li>
              ))}
            </ul>
          ) : null}

          {live.length ? (
            <ul className={styles.feed}>
              {shownLive.map((n) => (
                <li key={n.id} className={styles.feedItem}>
                  <Avatar note={n} size={28} />
                  <div className={styles.bubble}>
                    <p className={styles.bubbleText}>
                      {n.state ? <b className={styles.state}>{NOTE_STATES[n.state]}</b> : null}
                      {n.body}
                    </p>
                    <span className={styles.meta}>
                      <AuthorName nickname={n.author.nickname} threads={n.author.threads} />
                      <time dateTime={n.createdAt}>{timeAgo(n.createdAt, now)}</time>
                    </span>
                  </div>
                  <span className={styles.tools}>{tools(n)}</span>
                </li>
              ))}
            </ul>
          ) : notes ? (
            <p className={styles.empty}>아직 올라온 소식이 없어요.</p>
          ) : null}
          {live.length > 3 ? (
            <span>
              <TextButton size="sm" variant="neutral" onPress={() => setShowAllLive(!showAllLive)}>
                {showAllLive ? "접기" : `소식 ${live.length - 3}개 더 보기`}
              </TextButton>
            </span>
          ) : null}
        </section>
      ) : null}

      <section className={styles.section} aria-labelledby="review-title">
        <div className={styles.head}>
          <h2 id="review-title" className={styles.title}>
            다녀온 후기
          </h2>
          {reviews.length ? <span className={styles.sub}>{reviews.length}</span> : null}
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
              <li key={n.id} className={`${styles.card} ${n.photoUrls.length ? "" : styles.cardText}`}>
                {n.photoUrls.length ? (
                  <a href={n.photoUrls[0]} target="_blank" rel="noopener noreferrer" className={styles.cardPhoto}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={n.photoUrls[0]} alt="" loading="lazy" />
                    {n.photoUrls.length > 1 ? <span className={styles.photoCount}>+{n.photoUrls.length - 1}</span> : null}
                  </a>
                ) : null}
                {n.body ? <p className={styles.cardBody}>{n.body}</p> : null}
                <div className={styles.cardFoot}>
                  <Avatar note={n} size={20} />
                  <span className={styles.meta}>
                    <AuthorName nickname={n.author.nickname} threads={n.author.threads} />
                    <time dateTime={n.createdAt}>{timeAgo(n.createdAt, now)}</time>
                  </span>
                  <span className={styles.tools}>{tools(n)}</span>
                </div>
              </li>
            ))}
          </DragRow>
        ) : notes && composing !== "review" ? (
          <p className={styles.empty}>아직 후기가 없어요.</p>
        ) : null}
      </section>
    </div>
  );
}

/** 옆으로 넘기는 후기 카드 줄(마우스로 끌어도 넘어간다) */
function DragRow({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  useDragScroll(ref);
  return (
    <ul ref={ref} className={styles.cards}>
      {children}
    </ul>
  );
}

function Avatar({ note, size }: { note: ScheduleNote; size: number }) {
  const letter = (note.author.threads ?? note.author.nickname).slice(0, 1).toUpperCase();
  return note.author.avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={note.author.avatarUrl} alt="" className={styles.avatar} style={{ width: size, height: size }} />
  ) : (
    <span className={styles.avatar} style={{ width: size, height: size, fontSize: Math.round(size * 0.45) }} aria-hidden="true">
      {letter}
    </span>
  );
}

function LiveComposer({ scheduleId, onDone, onCancel }: { scheduleId: number; onDone: () => Promise<void>; onCancel: () => void }) {
  const [state, setState] = useState<NoteState | null>(null);
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  useDragScroll(rowRef);

  async function submit() {
    setPending(true);
    try {
      const res = await addScheduleNote({ scheduleId, kind: "live", state, body, photoPaths: [] });
      toast.show({ message: res.ok ? "소식을 남겼어요" : res.message, icon: res.ok ? "success" : "error" });
      if (res.ok) await onDone();
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.composer}>
      {/* 상태는 한 줄 가로 스크롤 칩 */}
      <div ref={rowRef} className={styles.stateRow} role="radiogroup" aria-label="지금 상황">
        {(Object.keys(NOTE_STATES) as NoteState[]).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={state === k}
            className={`${styles.stateChip} ${state === k ? styles.stateChipOn : ""}`}
            onClick={() => setState(state === k ? null : k)}
          >
            {NOTE_STATES[k]}
          </button>
        ))}
      </div>
      <TextField label="한 줄" isLabelHidden value={body} onChange={setBody} maxLength={100} placeholder="예: 입장 대기 30분 정도예요" />
      <div className={styles.actions}>
        <Button variant="ghost" size="sm" onPress={onCancel} isDisabled={pending}>
          취소
        </Button>
        <Button variant="primary" size="sm" isPending={pending} isDisabled={!state && !body.trim()} onPress={submit}>
          올리기
        </Button>
      </div>
    </div>
  );
}

function ReviewComposer({ scheduleId, ownerId, onDone, onCancel }: { scheduleId: number; ownerId: string; onDone: () => Promise<void>; onCancel: () => void }) {
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const photos = usePhotoUploads({ bucket: "brags", ownerId, folder: (id) => id, max: REVIEW_PHOTOS });

  async function submit() {
    setPending(true);
    try {
      const res = await addScheduleNote({ scheduleId, kind: "review", state: null, body, photoPaths: photos.paths });
      toast.show({ message: res.ok ? "후기를 남겼어요" : res.message, icon: res.ok ? "success" : "error" });
      if (res.ok) await onDone();
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.composer}>
      <PhotoField
        label="사진"
        items={photos.photos}
        onSelect={(files) => photos.upload(files).catch((e: Error) => toast.show({ message: e.message, icon: "error" }))}
        onRemove={photos.remove}
        onMove={photos.move}
        maxCount={REVIEW_PHOTOS}
        isDisabled={pending}
        coverBadge={false}
      />
      <TextArea label="후기" isLabelHidden value={body} onChange={setBody} maxLength={500} placeholder="예: 굿즈 종류가 많았고 포토존이 예뻤어요" />
      <div className={styles.actions}>
        <Button variant="ghost" size="sm" onPress={onCancel} isDisabled={pending}>
          취소
        </Button>
        <Button variant="primary" size="sm" isPending={pending} isDisabled={photos.uploading || (!body.trim() && !photos.paths.length)} onPress={submit}>
          올리기
        </Button>
      </div>
    </div>
  );
}
