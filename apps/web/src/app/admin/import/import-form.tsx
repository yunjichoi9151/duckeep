"use client";

// 스레드 글 붙여넣기 → 같은 상품 소식끼리 묶은 목록 → 하나씩 열어 칸 채우기·사진 넣기·저장.
// 여러 글을 한 번에 드래그해 복사해도 되고(글마다 맨 위 아이디 줄로 나눈다), 글 하나만 붙여도 된다.
// 목록은 이 탭에 기억해 둔다(저장하면 이 화면으로 돌아오므로, 돌아와서 다음 것을 이어서 연다).
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Badge, Button, TextArea, toast } from "@otbon/react";
import type { getScheduleFormOptions } from "@/lib/admin-data";
import { draftDateLabel, splitPastedPosts } from "@/lib/threads-paste";
import { clipboardHtmlToText } from "@/lib/clipboard-html";
import { ScheduleForm } from "../schedules/schedule-form";
import { analyzeImport, applyImport } from "./actions";
import type { ImportItem } from "./plan";
import styles from "./import.module.css";
import { actionErrorMessage } from "@/lib/stale-action";

/** 지금 글을 받아 옮기는 협업 계정(제보자 칸에 미리 넣는다) */
const REPORTER = "figuredaisuki";
const QUEUE_KEY = "duckeep:import-queue";

type Options = Awaited<ReturnType<typeof getScheduleFormOptions>>;
type Entry = ImportItem & { done?: { id: number; how: "new" | "update" } };
type Queue = { entries: Entry[]; open: string | null };

const listeners = new Set<() => void>();
let cache: Queue | null = null;
function readQueue(): Queue {
  if (cache) return cache;
  try {
    cache = JSON.parse(sessionStorage.getItem(QUEUE_KEY) ?? "null") ?? { entries: [], open: null };
  } catch {
    cache = { entries: [], open: null };
  }
  return cache!;
}
function writeQueue(q: Queue) {
  cache = q;
  try {
    sessionStorage.setItem(QUEUE_KEY, JSON.stringify(q));
  } catch {
    // 기억하지 못해도 이번 화면에서는 쓴다
  }
  listeners.forEach((l) => l());
}
const EMPTY: Queue = { entries: [], open: null };
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function ImportForm({ options }: { options: Options }) {
  const queue = useSyncExternalStore(subscribe, readQueue, () => EMPTY);
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"form" | "match">("form");
  const [pending, start] = useTransition();
  const params = useSearchParams();
  const router = useRouter();
  const current = queue.entries.find((e) => e.key === queue.open) ?? null;

  // 저장하고 돌아오면(?saved=번호) 열려 있던 것을 끝난 것으로 표시하고 다음 것을 연다
  useEffect(() => {
    const saved = Number(params.get("saved"));
    const q = readQueue();
    if (!saved || !q.open) return;
    const entries = q.entries.map((e) => (e.key === q.open ? { ...e, done: { id: saved, how: "new" as const } } : e));
    writeQueue({ entries, open: entries.find((e) => !e.done)?.key ?? null });
    router.replace("/admin/import");
  }, [params, router]);

  // 가져오기에서 저장하면(화면은 그대로) 열려 있던 것을 끝난 것으로 표시하고 다음 것을 연다
  const markSaved = (id: number) => {
    const q = readQueue();
    if (!q.open) return;
    const entries = q.entries.map((e) => (e.key === q.open ? { ...e, done: { id, how: "new" as const } } : e));
    writeQueue({ entries, open: entries.find((e) => !e.done)?.key ?? null });
    window.scrollTo({ top: 0 });
  };

  const openEntry = (e: Entry | null) => {
    writeQueue({ ...readQueue(), open: e?.key ?? null });
    setMode(e?.match && e.action !== "new" ? "match" : "form");
  };

  const read = (raw: string) =>
    start(async () => {
      const posts = splitPastedPosts(raw);
      let r: Awaited<ReturnType<typeof analyzeImport>>;
      try {
        r = await analyzeImport(
          posts.map((p) => p.text),
          REPORTER,
        );
      } catch (e) {
        // 붙여 넣은 글은 칸에 남겨 둔다(새로고침 전에 복사해 둘 수 있게)
        setText(raw);
        toast.show({ message: actionErrorMessage(e, "글을 읽지 못했어요. 잠시 후 다시 해 주세요"), icon: "error" });
        return;
      }
      setText("");
      if (r.error) {
        toast.show({ message: r.error, icon: "error" });
        return;
      }
      // 이미 목록에 있는 상품(같은 이름)은 다시 넣지 않는다
      const known = new Set(readQueue().entries.map((e) => e.draft.title));
      const fresh = r.items.filter((i) => !known.has(i.draft.title));
      const skipped = posts.length - r.items.reduce((n, i) => n + i.merged, 0);
      const q = readQueue();
      const entries: Entry[] = [...q.entries, ...fresh];
      // 열려 있는 게 없거나 끝난 것이면 새로 들어온 첫 번째를 연다
      const keepOpen = q.open && entries.some((e) => e.key === q.open && !e.done);
      const open = keepOpen ? q.open : (fresh[0]?.key ?? q.open);
      writeQueue({ entries, open });
      const opened = entries.find((e) => e.key === open);
      if (!keepOpen && opened) setMode(opened.match && opened.action !== "new" ? "match" : "form");
      toast.show({
        message: `글 ${posts.length}개 → 일정 후보 ${fresh.length}개${skipped > 0 ? ` (발매 정보 없는 글 ${skipped}개 뺌)` : ""}${r.items.length > fresh.length ? ` · 이미 목록에 있는 ${r.items.length - fresh.length}개` : ""}`,
      });
    });

  const applyToMatch = () =>
    start(async () => {
      if (!current?.match) return;
      let r: Awaited<ReturnType<typeof applyImport>>[number] | undefined;
      try {
        [r] = await applyImport([{ draft: current.draft, action: "update", matchId: current.match.id }], REPORTER);
      } catch (e) {
        toast.show({ message: actionErrorMessage(e, "반영하지 못했어요"), icon: "error" });
        return;
      }
      if (!r?.ok) {
        toast.show({ message: r?.message ?? "반영하지 못했어요", icon: "error" });
        return;
      }
      toast.show({ message: `${current.match.title}에 반영했어요` });
      const entries = readQueue().entries.map((e) => (e.key === current.key ? { ...e, done: { id: current.match!.id, how: "update" as const } } : e));
      const next = entries.find((e) => !e.done) ?? null;
      writeQueue({ entries, open: next?.key ?? null });
      setMode(next?.match && next.action !== "new" ? "match" : "form");
    });

  const left = queue.entries.filter((e) => !e.done).length;

  return (
    <div className={styles.wrap}>
      {/* 서식 있는 복사본(HTML)이 있으면 그걸 읽는다: 그냥 글자로 붙이면 링크가 잘린 글자만 들어온다 */}
      <div
        onPaste={(e) => {
          const html = e.clipboardData.getData("text/html");
          if (!html) return;
          e.preventDefault();
          read(clipboardHtmlToText(html));
        }}
      >
      <TextArea
        label="스레드 글 붙여넣기"
        value={text}
        onChange={(v) => (v.length - text.length > 20 ? read(v) : setText(v))}
        placeholder="글 하나 또는 여러 개를 드래그해 복사해서 붙여넣어 주세요"
        isDisabled={pending}
      />
      </div>

      {queue.entries.length ? (
        <section className={styles.list} aria-label="옮길 일정">
          <div className={styles.itemHead}>
            <span className={styles.summary}>
              옮길 일정 {queue.entries.length}개 · 남은 것 {left}개
            </span>
            <Button size="sm" variant="ghost" onPress={() => writeQueue({ entries: [], open: null })}>
              목록 비우기
            </Button>
          </div>
          <ol className={styles.queue}>
            {queue.entries.map((e) => (
              <li key={e.key} className={e.key === queue.open ? styles.queueOn : undefined}>
                <button type="button" onClick={() => openEntry(e)} className={styles.queueButton}>
                  <span className={styles.queueTitle}>{e.draft.title}</span>
                  <span className={styles.date}>{draftDateLabel(e.draft)}</span>
                  {e.done ? (
                    <Badge tone="success">{e.done.how === "new" ? "저장함" : "반영함"}</Badge>
                  ) : e.match && e.action !== "new" ? (
                    <Badge tone="accent">기존 일정</Badge>
                  ) : e.match ? (
                    <Badge tone="neutral">비슷한 일정 있음</Badge>
                  ) : (
                    <Badge tone="accent">새 일정</Badge>
                  )}
                </button>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {current?.done ? (
        <div className={styles.match} role="status">
          <span>
            <Link href={`/admin/schedules/${current.done.id}`}>{current.match?.title ?? current.draft.title}</Link>
            {current.done.how === "new" ? " 저장했어요." : "에 반영했어요."}
          </span>
        </div>
      ) : null}

      {current && !current.done && current.match ? (
        <div className={styles.match}>
          <span>
            {current.action === "new" ? "비슷한 일정이 있어요" : "이미 있는 일정이에요"}:{" "}
            <Link href={`/admin/schedules/${current.match.id}`} target="_blank">
              {current.match.title}
            </Link>{" "}
            ({current.match.period}
            {current.match.status !== "published" ? " · 숨김" : ""})
          </span>
          <span>{current.match.changes.length ? `반영하면: ${current.match.changes.join(" · ")}` : "반영할 새 내용이 없어요"}</span>
          {current.merged > 1 ? <span>소식 {current.merged}개를 하나로 묶었어요</span> : null}
          <div className={styles.buttons}>
            {current.match.changes.length ? (
              <Button size="sm" onPress={applyToMatch} isPending={pending}>
                기존 일정에 반영
              </Button>
            ) : null}
            {mode === "match" ? (
              <Button size="sm" variant="outline" onPress={() => setMode("form")}>
                다른 상품이에요, 새로 만들기
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {current && !current.done && mode === "form" ? (
        <ScheduleForm key={current.key} options={options} draft={{ ...current.draft, reporter: REPORTER }} returnTo="/admin/import" onSaved={markSaved} />
      ) : null}
    </div>
  );
}
