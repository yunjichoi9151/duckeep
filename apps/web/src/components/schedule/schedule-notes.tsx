"use client";

// 일정 화면 아래의 현장 소식·다녀온 후기.
// 현장 소식: 열린 동안만 남길 수 있고, 최근 몇 시간 것만 보인다(줄·품절·특전 소진 같은 지금 상황).
// 다녀온 후기: 시작한 뒤부터 남길 수 있고, 글 한 줄이나 사진 몇 장.
// 늘 새로 읽어야 하므로 캐시된 일정 화면과 따로, 화면이 열릴 때 서버에서 읽어 온다.
import { useCallback, useEffect, useState } from "react";
import { Button, TextArea, TextButton, TextField, toast } from "@otbon/react";
import { scheduleStatus } from "@duckeep/shared";
import { addScheduleNote, deleteScheduleNote, loadScheduleNotes } from "@/app/schedule/note-actions";
import { AuthorName } from "@/components/member/author-name";
import { ReportButton } from "@/components/member/report-button";
import { useMember } from "@/components/member/use-member";
import { usePhotoUploads } from "@/components/form/use-photo-uploads";
import { PhotoField } from "@/components/form/photo-field";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import { LIVE_HOURS, NOTE_STATES, REVIEW_PHOTOS, timeAgo, type NoteState, type ScheduleNote } from "@/lib/schedule-notes";
import { useSeoulToday } from "@/lib/use-seoul-today";
import formStyles from "@/components/form/form.module.css";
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

  return (
    <div className={styles.wrap}>
      {ongoing ? (
        <section className={styles.section} aria-labelledby="live-title">
          <div className={styles.head}>
            <h2 id="live-title" className={styles.title}>
              현장 소식
            </h2>
            <span className={styles.sub}>최근 {LIVE_HOURS}시간</span>
          </div>
          {userId ? <LiveComposer scheduleId={scheduleId} onDone={reload} /> : <LoginLink href={loginHref} />}
          {notes?.live.length ? (
            <ul className={styles.liveList}>
              {notes.live.map((n) => (
                <li key={n.id} className={styles.liveItem}>
                  <div className={styles.liveMain}>
                    {n.state ? <span className={styles.state}>{NOTE_STATES[n.state]}</span> : null}
                    {n.body ? <span className={styles.liveBody}>{n.body}</span> : null}
                  </div>
                  <div className={styles.meta}>
                    <AuthorName nickname={n.author.nickname} threads={n.author.threads} />
                    <span aria-hidden="true">·</span>
                    <time dateTime={n.createdAt}>{timeAgo(n.createdAt, now)}</time>
                    <span className={styles.tools}>{tools(n)}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : notes ? (
            <p className={styles.empty}>아직 올라온 소식이 없어요.</p>
          ) : null}
        </section>
      ) : null}

      <section className={styles.section} aria-labelledby="review-title">
        <div className={styles.head}>
          <h2 id="review-title" className={styles.title}>
            다녀온 후기
          </h2>
          {notes?.reviews.length ? <span className={styles.sub}>{notes.reviews.length}개</span> : null}
        </div>
        {userId ? <ReviewComposer scheduleId={scheduleId} ownerId={userId} onDone={reload} /> : <LoginLink href={loginHref} />}
        {notes?.reviews.length ? (
          <ul className={styles.reviewList}>
            {notes.reviews.map((n) => (
              <li key={n.id} className={styles.review}>
                <div className={styles.reviewHead}>
                  {n.author.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={n.author.avatarUrl} alt="" className={styles.avatar} />
                  ) : (
                    <span className={styles.avatar} aria-hidden="true">
                      {n.author.nickname.slice(0, 1)}
                    </span>
                  )}
                  <div className={styles.meta}>
                    <AuthorName nickname={n.author.nickname} threads={n.author.threads} />
                    <span aria-hidden="true">·</span>
                    <time dateTime={n.createdAt}>{timeAgo(n.createdAt, now)}</time>
                  </div>
                  <span className={styles.tools}>{tools(n)}</span>
                </div>
                {n.body ? <p className={styles.reviewBody}>{n.body}</p> : null}
                {n.photoUrls.length ? (
                  <div className={styles.photos}>
                    {n.photoUrls.map((u) => (
                      <a key={u} href={u} target="_blank" rel="noopener noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={u} alt="" loading="lazy" />
                      </a>
                    ))}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        ) : notes ? (
          <p className={styles.empty}>아직 후기가 없어요.</p>
        ) : null}
      </section>
    </div>
  );
}

function LoginLink({ href }: { href: string }) {
  return (
    <p className={styles.login}>
      <TextButton href={href} size="sm">
        로그인하고 남기기
      </TextButton>
    </p>
  );
}

function LiveComposer({ scheduleId, onDone }: { scheduleId: number; onDone: () => Promise<void> }) {
  const [state, setState] = useState<NoteState | null>(null);
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);

  async function submit() {
    setPending(true);
    try {
      const res = await addScheduleNote({ scheduleId, kind: "live", state, body, photoPaths: [] });
      toast.show({ message: res.ok ? "소식을 남겼어요" : res.message, icon: res.ok ? "success" : "error" });
      if (res.ok) {
        setState(null);
        setBody("");
        await onDone();
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.composer}>
      <div className={formStyles.choiceRow} role="radiogroup" aria-label="지금 상황">
        {(Object.keys(NOTE_STATES) as NoteState[]).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={state === k}
            className={`${formStyles.choice} ${state === k ? formStyles.choiceOn : ""}`}
            onClick={() => setState(state === k ? null : k)}
          >
            {NOTE_STATES[k]}
          </button>
        ))}
      </div>
      <div className={styles.inline}>
        <TextField label="한 줄" isLabelHidden value={body} onChange={setBody} maxLength={100} placeholder="예: 입장 대기 30분 정도예요" />
        <Button variant="primary" isPending={pending} isDisabled={!state && !body.trim()} onPress={submit}>
          올리기
        </Button>
      </div>
    </div>
  );
}

function ReviewComposer({ scheduleId, ownerId, onDone }: { scheduleId: number; ownerId: string; onDone: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const photos = usePhotoUploads({ bucket: "brags", ownerId, folder: (id) => id, max: REVIEW_PHOTOS });

  if (!open) {
    return (
      <Button variant="secondary" size="sm" onPress={() => setOpen(true)} className={styles.openButton}>
        후기 남기기
      </Button>
    );
  }

  async function submit() {
    setPending(true);
    try {
      const res = await addScheduleNote({ scheduleId, kind: "review", state: null, body, photoPaths: photos.paths });
      toast.show({ message: res.ok ? "후기를 남겼어요" : res.message, icon: res.ok ? "success" : "error" });
      if (res.ok) {
        setBody("");
        setOpen(false);
        await onDone();
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.composer}>
      <TextArea label="후기" isLabelHidden value={body} onChange={setBody} maxLength={500} placeholder="예: 굿즈 종류가 많았고 포토존이 예뻤어요" />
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
      <div className={styles.actions}>
        <Button variant="ghost" size="sm" onPress={() => setOpen(false)} isDisabled={pending}>
          취소
        </Button>
        <Button
          variant="primary"
          size="sm"
          isPending={pending}
          isDisabled={photos.uploading || (!body.trim() && !photos.paths.length)}
          onPress={submit}
        >
          올리기
        </Button>
      </div>
    </div>
  );
}
