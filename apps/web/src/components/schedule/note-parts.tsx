"use client";

// 실시간 소식·후기 화면 조각(일정 화면, 실시간 소식 전체 창, 후기 전체 페이지가 함께 쓴다).
import { useRef, useState } from "react";
import { Button, Dialog, TextArea, TextButton, TextField, toast } from "@otbon/react";
import { addScheduleNote, deleteScheduleNote } from "@/app/schedule/note-actions";
import { AuthorName } from "@/components/member/author-name";
import { ReportButton } from "@/components/member/report-button";
import { usePhotoUploads } from "@/components/form/use-photo-uploads";
import { PhotoField } from "@/components/form/photo-field";
import { useDragScroll } from "@/lib/use-drag-scroll";
import { NOTE_STATES, REVIEW_PHOTOS, noteTime, type NoteState, type ScheduleNote } from "@/lib/schedule-notes";
import styles from "./schedule-notes.module.css";
import { actionErrorMessage } from "@/lib/stale-action";

export function NoteAvatar({ note, size }: { note: ScheduleNote; size: number }) {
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

/** 내 글이면 삭제하기(한 번 더 묻는다), 남의 글이면 ⋯ 안의 신고 */
export function NoteTools({ note, scheduleId, onRemoved }: { note: ScheduleNote; scheduleId: number; onRemoved: () => void }) {
  const [open, setOpen] = useState(false);
  if (!note.mine) return <ReportButton kind="note" id={note.id} path={`/schedule/${scheduleId}`} asMenu />;
  return (
    <>
      <TextButton size="sm" variant="neutral" onPress={() => setOpen(true)}>
        삭제하기
      </TextButton>
      <Dialog
        isOpen={open}
        onOpenChange={setOpen}
        variant="danger"
        title={note.kind === "review" ? "후기를 삭제할까요?" : "소식을 삭제할까요?"}
        description="삭제하면 되돌릴 수 없어요."
        confirmLabel="삭제하기"
        cancelLabel="취소"
        onConfirm={async () => {
          let res: Awaited<ReturnType<typeof deleteScheduleNote>>;
          try {
            res = await deleteScheduleNote(note.id);
          } catch (e) {
            res = { ok: false, message: actionErrorMessage(e, "삭제하지 못했어요") };
          }
          toast.show({ message: res.ok ? "삭제했어요" : res.message, icon: res.ok ? "success" : "error" });
          if (res.ok) onRemoved();
        }}
      />
    </>
  );
}

/** 실시간 소식 한 줄: 프로필 사진 + 말풍선 */
export function LiveItem({ note, now, scheduleId, onRemoved, old = false }: { note: ScheduleNote; now: number; scheduleId: number; onRemoved: () => void; old?: boolean }) {
  return (
    <li className={`${styles.feedItem} ${old ? styles.old : ""}`}>
      <NoteAvatar note={note} size={28} />
      <div className={styles.bubble}>
        <p className={styles.bubbleText}>
          {note.state ? <b className={styles.state}>{NOTE_STATES[note.state]}</b> : null}
          {note.body}
        </p>
        <span className={styles.meta}>
          <AuthorName nickname={note.author.nickname} threads={note.author.threads} userId={note.author.id} levelStep={note.author.levelStep} />
          <time dateTime={note.createdAt}>{noteTime(note.createdAt, now)}</time>
        </span>
      </div>
      <span className={styles.tools}>
        <NoteTools note={note} scheduleId={scheduleId} onRemoved={onRemoved} />
      </span>
    </li>
  );
}

/** 후기 카드(사진이 있으면 사진이 위). onOpen이 있으면 누르면 크게 보기 */
export function ReviewCard({
  note,
  now,
  scheduleId,
  onRemoved,
  onOpen,
  wide = false,
}: {
  note: ScheduleNote;
  now: number;
  scheduleId: number;
  onRemoved: () => void;
  onOpen?: () => void;
  /** 격자 칸(폭을 칸에 맞춘다) */
  wide?: boolean;
}) {
  const photo = note.photoUrls[0];
  const inner = (
    <>
      {photo ? (
        <span className={styles.cardPhoto}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" loading="lazy" draggable={false} />
          {note.photoUrls.length > 1 ? <span className={styles.photoCount}>+{note.photoUrls.length - 1}</span> : null}
        </span>
      ) : null}
      {note.body ? <span className={styles.cardBody}>{note.body}</span> : null}
    </>
  );
  return (
    <li className={`${styles.card} ${photo ? "" : styles.cardText} ${wide ? styles.cardWide : ""}`}>
      {onOpen ? (
        <button type="button" className={styles.cardOpen} onClick={onOpen} aria-label={`후기 크게 보기: ${note.body.slice(0, 30) || "사진"}`}>
          {inner}
        </button>
      ) : (
        <div className={styles.cardOpen}>{inner}</div>
      )}
      <div className={styles.cardFoot}>
        <NoteAvatar note={note} size={20} />
        <span className={styles.meta}>
          <AuthorName nickname={note.author.nickname} threads={note.author.threads} userId={note.author.id} levelStep={note.author.levelStep} />
          <time dateTime={note.createdAt}>{noteTime(note.createdAt, now)}</time>
        </span>
        <span className={styles.tools}>
          <NoteTools note={note} scheduleId={scheduleId} onRemoved={onRemoved} />
        </span>
      </div>
    </li>
  );
}

/** 후기 하나 크게 보기(사진 전부 + 글 전체) */
export function ReviewDetail({ note, now }: { note: ScheduleNote; now: number }) {
  return (
    <div className={styles.detail}>
      {note.photoUrls.length ? (
        <div className={styles.detailPhotos}>
          {note.photoUrls.map((u) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={u} src={u} alt="" />
          ))}
        </div>
      ) : null}
      {note.body ? <p className={styles.detailBody}>{note.body}</p> : null}
      <span className={styles.cardFoot}>
        <NoteAvatar note={note} size={24} />
        <span className={styles.meta}>
          <AuthorName nickname={note.author.nickname} threads={note.author.threads} userId={note.author.id} levelStep={note.author.levelStep} />
          <time dateTime={note.createdAt}>{noteTime(note.createdAt, now)}</time>
        </span>
      </span>
    </div>
  );
}

/** 마우스로도 끌어 넘기는 가로 줄 */
export function DragRow({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLUListElement>(null);
  useDragScroll(ref);
  return (
    <ul ref={ref} className={className ?? styles.cards}>
      {children}
    </ul>
  );
}

/** 칩 고르기(가로로 넘기는 한 줄). 고른 것을 다시 누르면 풀린다(allowEmpty) */
export function ChipRow<T extends string>({
  label,
  options,
  value,
  onChange,
  allowEmpty = false,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T | null;
  onChange: (v: T | null) => void;
  allowEmpty?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDragScroll(ref);
  return (
    <div ref={ref} className={styles.stateRow} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          className={`${styles.stateChip} ${value === o.id ? styles.stateChipOn : ""}`}
          onClick={() => onChange(value === o.id && allowEmpty ? null : o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const STATE_OPTIONS = (Object.keys(NOTE_STATES) as NoteState[]).map((k) => ({ id: k, label: NOTE_STATES[k] }));

export function LiveComposer({ scheduleId, onDone, onCancel }: { scheduleId: number; onDone: () => Promise<void>; onCancel: () => void }) {
  const [state, setState] = useState<NoteState | null>(null);
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);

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
      <ChipRow label="지금 상황" options={STATE_OPTIONS} value={state} onChange={setState} allowEmpty />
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

export function ReviewComposer({ scheduleId, ownerId, onDone, onCancel }: { scheduleId: number; ownerId: string; onDone: () => Promise<void>; onCancel: () => void }) {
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
