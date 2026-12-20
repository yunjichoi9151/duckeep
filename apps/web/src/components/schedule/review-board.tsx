"use client";

// 후기 전체(/schedule/[id]/reviews): 2열 격자(넓은 화면 4열), "사진 있는 후기"만 거르기. 내리면 20개씩 이어서 불러온다.
// 하나를 누르면 아래에서 올라오는 창으로 크게 본다.
import { useCallback, useEffect, useRef, useState } from "react";
import { useInfinite } from "@/lib/use-infinite";
import { BottomSheet, TextButton } from "@otbon/react";
import { loadNotesPage } from "@/app/schedule/note-actions";
import { PlusIcon } from "@/components/icons";
import { useMember } from "@/components/member/use-member";
import type { ScheduleNote } from "@/lib/schedule-notes";
import { ChipRow, ReviewCard, ReviewComposer, ReviewDetail } from "./note-parts";
import styles from "./schedule-notes.module.css";

type Filter = "all" | "photos";

export function ReviewBoard({ scheduleId, title = "다녀온 후기" }: { scheduleId: number; title?: string }) {
  const { userId } = useMember();
  const [filter, setFilter] = useState<Filter>("all");
  const [items, setItems] = useState<ScheduleNote[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(0);
  const [opened, setOpened] = useState<ScheduleNote | null>(null);
  const [composing, setComposing] = useState(false);

  const load = useCallback(
    async (reset: boolean, before?: string) => {
      setLoading(true);
      try {
        const res = await loadNotesPage(scheduleId, "review", { before, photosOnly: filter === "photos" });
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
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 처음과 거르기를 바꿀 때 처음부터 읽는다
    void load(true);
  }, [load]);

  const refresh = () => void load(true);
  const sentinel = useRef<HTMLDivElement>(null);
  useInfinite(sentinel, hasMore && !loading, () => load(false, items[items.length - 1]?.createdAt));

  return (
    <div className={styles.board}>
      <div className={styles.boardBar}>
        <ChipRow
          label="후기 거르기"
          options={[
            { id: "all", label: total != null && filter === "all" ? `전체 ${total}` : "전체" },
            { id: "photos", label: total != null && filter === "photos" ? `사진 있는 후기 ${total}` : "사진 있는 후기" },
          ]}
          value={filter}
          onChange={(v) => setFilter(v ?? "all")}
        />
        <span className={styles.headAction}>
          {userId ? (
            composing ? null : (
              <TextButton size="sm" iconStart={<PlusIcon />} onPress={() => setComposing(true)}>
                후기 쓰기
              </TextButton>
            )
          ) : (
            <TextButton size="sm" href={`/login?next=${encodeURIComponent(`/schedule/${scheduleId}/reviews`)}`}>
              로그인하고 후기 쓰기
            </TextButton>
          )}
        </span>
      </div>

      {composing && userId ? (
        <ReviewComposer
          scheduleId={scheduleId}
          ownerId={userId}
          onCancel={() => setComposing(false)}
          onDone={async () => {
            setComposing(false);
            await load(true);
          }}
        />
      ) : null}

      {items.length ? (
        <ul className={styles.grid}>
          {items.map((n) => (
            <ReviewCard key={n.id} note={n} now={now} scheduleId={scheduleId} onRemoved={refresh} onOpen={() => setOpened(n)} wide />
          ))}
        </ul>
      ) : !loading && total != null ? (
        <p className={styles.empty}>{filter === "photos" ? "사진 있는 후기가 없어요." : "아직 후기가 없어요."}</p>
      ) : null}

      {hasMore ? (
        <div ref={sentinel} className={styles.sentinel} aria-live="polite">
          {loading ? "불러오는 중…" : null}
        </div>
      ) : null}

      <BottomSheet isOpen={!!opened} onOpenChange={(v) => !v && setOpened(null)} title={title} showClose>
        {opened ? <ReviewDetail note={opened} now={now} /> : null}
      </BottomSheet>
    </div>
  );
}
