"use client";

// 글 하나 붙여넣기 → 칸 채우기. 이미 있는 일정(같은 상품의 새 소식)이면 그 일정에 반영할지, 새로 만들지 고른다.
import { useState, useTransition } from "react";
import Link from "next/link";
import { Button, TextArea, toast } from "@otbon/react";
import type { getScheduleFormOptions } from "@/lib/admin-data";
import { ScheduleForm } from "../schedules/schedule-form";
import { analyzeImport, applyImport } from "./actions";
import type { ImportItem } from "./plan";
import styles from "./import.module.css";

/** 지금 글을 받아 옮기는 협업 계정(제보자 칸에 미리 넣는다) */
const REPORTER = "figuredaisuki";

type Options = Awaited<ReturnType<typeof getScheduleFormOptions>>;

export function ImportForm({ options }: { options: Options }) {
  const [text, setText] = useState("");
  const [item, setItem] = useState<ImportItem | null>(null);
  const [seq, setSeq] = useState(0);
  const [mode, setMode] = useState<"form" | "match">("form");
  const [applied, setApplied] = useState<{ id: number; title: string; message: string } | null>(null);
  const [pending, start] = useTransition();

  const read = (raw: string) =>
    start(async () => {
      const r = await analyzeImport(raw, REPORTER);
      setText("");
      setApplied(null);
      const first = r.items[0] ?? null;
      if (!first) {
        setItem(null);
        toast.show({ message: "상품 이름을 찾지 못했어요. 글을 다시 복사해 주세요", icon: "error" });
        return;
      }
      setItem(first);
      setSeq((n) => n + 1);
      // 같은 상품의 일정이 이미 있으면 먼저 그걸 보여 준다. 날짜가 없는 글도 칸은 채워 두고 날짜만 직접 넣게 한다
      setMode(first.match && first.action !== "new" ? "match" : "form");
      if (!first.draft.startsOn && !first.draft.month) toast.show({ message: "발매일을 찾지 못했어요. 날짜는 직접 넣어 주세요" });
    });

  const applyToMatch = () =>
    start(async () => {
      if (!item?.match) return;
      const [r] = await applyImport([{ draft: item.draft, action: "update", matchId: item.match.id }], REPORTER);
      if (!r?.ok) {
        toast.show({ message: r?.message ?? "반영하지 못했어요", icon: "error" });
        return;
      }
      setApplied({ id: item.match.id, title: item.match.title, message: r.message });
      setItem(null);
    });

  return (
    <div className={styles.wrap}>
      <TextArea
        label="스레드 글 붙여넣기"
        value={text}
        onChange={(v) => (v.length - text.length > 20 ? read(v) : setText(v))}
        placeholder="글 하나를 통째로 복사해 붙여넣어 주세요"
        isDisabled={pending}
      />

      {applied ? (
        <div className={styles.match} role="status">
          <span>
            <Link href={`/admin/schedules/${applied.id}`}>{applied.title}</Link>에 반영했어요: {applied.message}
          </span>
          <span>사진을 바꾸거나 더 넣으려면 일정을 열어 주세요. 다음 글을 붙여넣어도 돼요.</span>
        </div>
      ) : null}

      {item?.match ? (
        <div className={styles.match}>
          <span>
            {item.action === "new" ? "비슷한 일정이 있어요" : "이미 있는 일정이에요"}:{" "}
            <Link href={`/admin/schedules/${item.match.id}`} target="_blank">
              {item.match.title}
            </Link>{" "}
            ({item.match.period}
            {item.match.status !== "published" ? " · 숨김" : ""})
          </span>
          <span>{item.match.changes.length ? `반영하면: ${item.match.changes.join(" · ")}` : "반영할 새 내용이 없어요"}</span>
          {item.merged > 1 ? <span>붙여넣은 글 안의 소식 {item.merged}개를 하나로 묶었어요</span> : null}
          <div className={styles.buttons}>
            {item.match.changes.length ? (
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

      {item && mode === "form" ? (
        <ScheduleForm key={seq} options={options} draft={{ ...item.draft, reporter: REPORTER }} returnTo="/admin/import" />
      ) : null}
    </div>
  );
}
