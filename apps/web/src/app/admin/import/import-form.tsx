"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { Button, EmptyState, Select, TextArea, TextField, toast } from "@otbon/react";
import { draftDateLabel } from "@/lib/threads-paste";
import { looksLikeHtml, threadsHtmlToText } from "@/lib/threads-html";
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

const ACTION_LABEL: Record<ImportAction, string> = { new: "새 일정 만들기(숨김)", update: "기존 일정 고치기", skip: "건너뛰기" };

export function ImportForm() {
  const [text, setText] = useState("");
  const [reporterInput, setReporterInput] = useState<string | null>(null);
  const remembered = useSyncExternalStore(noSubscribe, storedReporter, () => "");
  const reporterText = reporterInput ?? remembered;
  const [items, setItems] = useState<ImportItem[] | null>(null);
  const [reporter, setReporter] = useState<string | null>(null);
  const [choice, setChoice] = useState<Record<string, ImportAction>>({});
  const [results, setResults] = useState<ImportResult[] | null>(null);
  const [pending, start] = useTransition();

  const analyze = () =>
    start(async () => {
      // 개발자 도구에서 복사한 HTML이면 글자로 바꿔서 보낸다(잘리지 않은 링크 주소를 얻는다)
      const body = looksLikeHtml(text) ? threadsHtmlToText(text) : text;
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
      toast.show({ message: `${r.filter((x) => x.ok).length}개를 처리했어요` });
    });

  const counts = items ? (["new", "update", "skip"] as const).map((a) => items.filter((i) => (choice[i.key] ?? i.action) === a).length) : [0, 0, 0];

  return (
    <div className={styles.wrap}>
      <div className={formStyles.form}>
        <TextArea label="스레드 글(여러 개)" value={text} onChange={setText} placeholder="프로필에서 글 여러 개를 복사해 붙여넣어 주세요. 개발자 도구(F12)에서 복사한 HTML도 돼요" />
        <TextField label="제보자 스레드 아이디" value={reporterText} onChange={setReporterInput} placeholder="예: 아이디" />
        <div>
          <Button onPress={analyze} isPending={pending && !items} isDisabled={!text.trim()}>
            나눠 보기
          </Button>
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
