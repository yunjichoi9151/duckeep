"use client";

// 실시간 소식 전체(아래에서 올라오는 창). 상태로 거르고, 시간으로 묶는다(최근 1시간 / 오늘 / 어제 / 날짜).
// 지난 날 소식은 접어 두고 흐리게 보여 지금 정보로 착각하지 않게 한다. 내리면 20개씩 이어서 불러온다.
import { useCallback, useEffect, useRef, useState } from "react";
import { useInfinite } from "@/lib/use-infinite";
import { BottomSheet } from "@otbon/react";
import { loadNotesPage } from "@/app/schedule/note-actions";
import { NOTE_STATES, noteGroup, type NoteState, type ScheduleNote } from "@/lib/schedule-notes";
import { ChipRow, LiveItem } from "./note-parts";
import styles from "./schedule-notes.module.css";

type Filter = "all" | NoteState;
const FILTERS: { id: Filter; label: string }[] = [{ id: "all", label: "전체" }, ...(Object.keys(NOTE_STATES) as NoteState[]).map((k) => ({ id: k, label: NOTE_STATES[k] }))];

export function LiveSheet({ scheduleId, isOpen, onOpenChange, onChanged }: { scheduleId: number; isOpen: boolean; onOpenChange: (v: boolean) => void; onChanged: () => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [items, setItems] = useState<ScheduleNote[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(0);

  const load = useCallback(
    async (reset: boolean, before?: string) => {
      setLoading(true);
      try {
        const res = await loadNotesPage(scheduleId, "live", { before, state: filter === "all" ? null : filter });
        setItems((list) => (reset ? res.items : [...list, ...res.items]));
        setHasMore(res.hasMore);
        if (reset) setTotal(res.total);
        setNow(Date.now());
      } finally {
        setLoading(false);
      }
    },
    [scheduleId, filter],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 창을 열거나 거르기를 바꾸면 처음부터 읽는다
    if (isOpen) void load(true);
  }, [isOpen, load]);

  // 시간 묶음
  const groups: { key: string; label: string; old: boolean; items: ScheduleNote[] }[] = [];
  for (const n of items) {
    const g = noteGroup(n.createdAt, now);
    const last = groups[groups.length - 1];
    if (last?.key === g.key) last.items.push(n);
    else groups.push({ ...g, items: [n] });
  }
  const sentinel = useRef<HTMLDivElement>(null);
  useInfinite(sentinel, isOpen && hasMore && !loading, () => load(false, items[items.length - 1]?.createdAt));
  const refresh = () => {
    void load(true);
    onChanged();
  };

  return (
    <BottomSheet isOpen={isOpen} onOpenChange={onOpenChange} title={`실시간 소식 ${total}`} height="full" showClose>
      <div className={styles.sheet}>
        <ChipRow label="상황으로 거르기" options={FILTERS} value={filter} onChange={(v) => setFilter(v ?? "all")} />
        {groups.map((g, gi) =>
          g.old ? (
            <details key={g.key} className={styles.oldGroup}>
              <summary>
                {/* 아직 다 불러오지 않은 마지막 묶음은 개수를 세지 않는다 */}
                {g.label} 소식{hasMore && gi === groups.length - 1 ? "" : ` ${g.items.length}개`}
              </summary>
              <ul className={styles.feed}>
                {g.items.map((n) => (
                  <LiveItem key={n.id} note={n} now={now} scheduleId={scheduleId} onRemoved={refresh} old />
                ))}
              </ul>
            </details>
          ) : (
            <section key={g.key} className={styles.group}>
              <h3 className={styles.groupTitle}>{g.label}</h3>
              <ul className={styles.feed}>
                {g.items.map((n) => (
                  <LiveItem key={n.id} note={n} now={now} scheduleId={scheduleId} onRemoved={refresh} />
                ))}
              </ul>
            </section>
          ),
        )}
        {!loading && !items.length ? <p className={styles.empty}>{filter === "all" ? "아직 올라온 소식이 없어요." : "이 상황의 소식이 없어요."}</p> : null}
        {hasMore ? (
          <div ref={sentinel} className={styles.sentinel} aria-live="polite">
            {loading ? "불러오는 중…" : null}
          </div>
        ) : null}
      </div>
    </BottomSheet>
  );
}
