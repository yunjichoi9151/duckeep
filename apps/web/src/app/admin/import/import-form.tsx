"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { Button, EmptyState, Select, TextArea, TextField, toast } from "@otbon/react";
import { dateSpecificity, draftDateLabel, parseThreadsPost, splitThreadsPosts } from "@/lib/threads-paste";
import { looksLikeHtml, threadsHtmlToPosts, type CollectedPost } from "@/lib/threads-html";
import formStyles from "@/components/form/form.module.css";
import { analyzeImport, applyImport, type ImportResult } from "./actions";
import type { ImportAction, ImportItem } from "./plan";
import styles from "./import.module.css";

const REPORTER_KEY = "duckeep:paste-reporter";
const noSubscribe = () => () => {};
function storedReporter(): string {
  try {
    return localStorage.getItem(REPORTER_KEY) ?? "";
  } catch {
    return "";
  }
}

/** 발매 정보 항목(🗓️발매 등)이 있는 글인지 */
const hasRelease = (text: string) => dateSpecificity(parseThreadsPost(text, [])) > 0;

/** 붙여넣은 것(HTML 또는 글자) → 글 목록 */
function postsFrom(raw: string): CollectedPost[] {
  if (looksLikeHtml(raw)) return threadsHtmlToPosts(raw);
  return splitThreadsPosts(raw).map((text) => ({ key: text.trim(), text, postedAt: "" }));
}

const ACTION_LABEL: Record<ImportAction, string> = { new: "새 일정 만들기(숨김)", update: "기존 일정 고치기", skip: "건너뛰기" };

export function ImportForm() {
  const [text, setText] = useState("");
  // 담은 글(붙여넣을 때마다 쌓인다. 같은 글은 한 번만)
  const [collected, setCollected] = useState<CollectedPost[]>([]);
  const [lastAdd, setLastAdd] = useState<{ added: number; dup: number; noInfo: number } | null>(null);
  const [reporterInput, setReporterInput] = useState<string | null>(null);
  const remembered = useSyncExternalStore(noSubscribe, storedReporter, () => "");
  const reporterText = reporterInput ?? remembered;
  const [items, setItems] = useState<ImportItem[] | null>(null);
  const [reporter, setReporter] = useState<string | null>(null);
  const [choice, setChoice] = useState<Record<string, ImportAction>>({});
  const [results, setResults] = useState<ImportResult[] | null>(null);
  const [pending, start] = useTransition();

  // 붙여넣으면 바로 글을 뽑아 담고 칸을 비운다(발매 정보 항목이 있는 글만 담는다)
  const collect = (raw: string) => {
    const posts = postsFrom(raw);
    const known = new Set(collected.map((p) => p.key));
    let dup = 0;
    let noInfo = 0;
    const fresh: CollectedPost[] = [];
    for (const p of posts) {
      if (known.has(p.key)) dup++;
      else if (!hasRelease(p.text)) noInfo++;
      else {
        known.add(p.key);
        fresh.push(p);
      }
    }
    setCollected((c) => [...c, ...fresh]);
    setLastAdd({ added: fresh.length, dup, noInfo });
    setText("");
    setItems(null);
    setResults(null);
  };

  const analyze = () =>
    start(async () => {
      // 최신 글이 위로 오게(같은 상품 소식을 묶을 때 위에 있는 글을 최신으로 본다)
      const body = [...collected]
        .sort((a, b) => b.postedAt.localeCompare(a.postedAt))
        .map((p) => p.text)
        .join("\n\n");
      const r = await analyzeImport(body, reporterText);
      if (r.error) {
        toast.show({ message: r.error, icon: "error" });
        return;
      }
      try {
        localStorage.setItem(REPORTER_KEY, reporterText);
      } catch {
        // 기억하지 못해도 된다
      }
      setItems(r.items);
      setReporter(r.reporter);
      setChoice(Object.fromEntries(r.items.map((i) => [i.key, i.action])));
      setResults(null);
    });

  const apply = () =>
    start(async () => {
      if (!items) return;
      const decisions = items.map((i) => ({ draft: i.draft, action: choice[i.key] ?? i.action, matchId: i.match?.id ?? null }));
      const r = await applyImport(decisions, reporter);
      setResults(r);
      setItems(null);
      setText("");
      setCollected([]);
      setLastAdd(null);
      toast.show({ message: `${r.filter((x) => x.ok).length}개를 처리했어요` });
    });

  const counts = items ? (["new", "update", "skip"] as const).map((a) => items.filter((i) => (choice[i.key] ?? i.action) === a).length) : [0, 0, 0];

  return (
    <div className={styles.wrap}>
      <div className={formStyles.form}>
        <TextArea
          label="붙여넣기"
          value={text}
          onChange={(v) => (v.length - text.length > 20 ? collect(v) : setText(v))}
          placeholder="개발자 도구(F12)에서 복사한 HTML이나 글을 붙여넣으면 바로 담겨요. 스크롤하며 여러 번 붙여넣어 주세요"
        />
        {lastAdd ? (
          <p className={styles.summary} role="status">
            이번에 새로 담은 글 {lastAdd.added}개{lastAdd.dup ? ` · 이미 담은 글 ${lastAdd.dup}개` : ""}
            {lastAdd.noInfo ? ` · 발매 정보 없는 글 ${lastAdd.noInfo}개 건너뜀` : ""} · 전체 {collected.length}개
          </p>
        ) : null}
        {collected.length ? (
          <details className={styles.collected}>
            <summary>담은 글 {collected.length}개</summary>
            <ol>
              {[...collected]
                .sort((a, b) => b.postedAt.localeCompare(a.postedAt))
                .map((p) => (
                  <li key={p.key}>
                    {p.text.split("\n")[0]}
                    {p.postedAt ? <span> · {new Date(p.postedAt).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" })}</span> : null}
                  </li>
                ))}
            </ol>
          </details>
        ) : null}
        <TextField label="제보자 스레드 아이디" value={reporterText} onChange={setReporterInput} placeholder="예: 아이디" />
        <div className={styles.buttons}>
          <Button onPress={analyze} isPending={pending && !items} isDisabled={!collected.length}>
            담은 글 {collected.length}개 나눠 보기
          </Button>
          {collected.length ? (
            <Button
              variant="ghost"
              onPress={() => {
                setCollected([]);
                setLastAdd(null);
                setItems(null);
              }}
            >
              비우기
            </Button>
          ) : null}
        </div>
      </div>

      {items ? (
        items.length ? (
          <section className={styles.list} aria-label="가져올 글">
            <p className={styles.summary}>
              글 {items.reduce((n, i) => n + i.merged, 0)}개 → 일정 {items.length}개 · 새로 {counts[0]} · 고치기 {counts[1]} · 건너뛰기 {counts[2]}
            </p>
            {items.map((i) => {
              const act = choice[i.key] ?? i.action;
              const options = (["new", "update", "skip"] as const).filter((a) => a !== "update" || i.match).map((a) => ({ value: a, label: ACTION_LABEL[a] }));
              return (
                <article key={i.key} className={`${styles.item} ${act === "skip" ? styles.itemSkip : ""}`}>
                  <div className={styles.itemHead}>
                    <strong>{i.draft.title}</strong>
                    <span className={styles.date}>{draftDateLabel(i.draft)}</span>
                  </div>
                  <p className={styles.meta}>
                    {[i.draft.note, i.draft.imageCredit && `사진: ${i.draft.imageCredit}`, i.draft.tags.length ? `작품: ${i.draft.tags.join(", ")}` : "작품 태그 없음", i.merged > 1 ? `소식 ${i.merged}개를 하나로 묶었어요` : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {i.match ? (
                    <div className={styles.match}>
                      <span>
                        닮은 일정:{" "}
                        <Link href={`/admin/schedules/${i.match.id}`} target="_blank">
                          {i.match.title}
                        </Link>{" "}
                        ({i.match.period}
                        {i.match.status !== "published" ? " · 숨김" : ""} · 닮은 정도 {Math.round(i.match.score * 100)}%)
                      </span>
                      {i.match.changes.length ? <span>고치면: {i.match.changes.join(" · ")}</span> : <span>고칠 내용이 없어요</span>}
                    </div>
                  ) : null}
                  <p className={styles.why}>{i.why}</p>
                  <Select label="처리" options={options} value={act} onChange={(v) => v && setChoice((c) => ({ ...c, [i.key]: v as ImportAction }))} />
                </article>
              );
            })}
            <Button size="lg" isFullWidth onPress={apply} isPending={pending} isDisabled={counts[0] + counts[1] === 0}>
              새로 {counts[0]}개 · 고치기 {counts[1]}개 적용하기
            </Button>
          </section>
        ) : (
          <EmptyState title="발매 정보 글을 찾지 못했어요" description="'🗓️발매 :' 같은 항목이 있는 글을 붙여넣어 주세요." />
        )
      ) : null}

      {results ? (
        <section className={styles.list} aria-label="처리 결과">
          <p className={styles.summary}>처리 결과</p>
          {results.map((r, k) => (
            <article key={k} className={styles.item}>
              <div className={styles.itemHead}>
                {r.id ? <Link href={`/admin/schedules/${r.id}`}>{r.title}</Link> : <strong>{r.title}</strong>}
                <span className={styles.date}>{r.ok ? (r.action === "new" ? "새 초안" : "고침") : "실패"}</span>
              </div>
              <p className={styles.meta}>{r.message}</p>
            </article>
          ))}
        </section>
      ) : null}
    </div>
  );
}
