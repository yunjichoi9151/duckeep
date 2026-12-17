"use client";

// 작품 태그 고르기(일정·굿즈 자랑·추천템 공용).
// 고른 작품(진한 초록, ×로 빼기) → 검색칸 → 작품 목록 한 줄(옆으로 넘기기, 마우스로 끌기). 이름·줄임말로 찾는다.
// 찾는 작품이 없으면 그 이름으로 바로 추가 요청(관리 > 태그에서 확인).
import { useRef, useState } from "react";
import { Button, SearchField, toast } from "@otbon/react";
import { CloseIcon, PlusIcon } from "@/components/icons";
import { browserClient } from "@/components/member/use-member";
import { useDragScroll } from "@/lib/use-drag-scroll";
import { FormNotice } from "./form-section";
import styles from "./work-tag-select.module.css";

export type WorkTagOption = { name: string; kind: string; aliases?: string[] };

const keyOf = (s: string) => s.toLowerCase().replace(/[\s·:!！?？~\-_.,'"「」『』《》<>()]/g, "");

export function WorkTagSelect({
  label,
  tags,
  selected,
  onChange,
  max = 5,
  error,
}: {
  label: string;
  tags: WorkTagOption[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  max?: number;
  error?: string;
}) {
  const [query, setQuery] = useState("");
  const [requested, setRequested] = useState<string | null>(null);
  const rowRef = useRef<HTMLUListElement>(null);
  useDragScroll(rowRef);
  const works = tags.filter((t) => t.kind === "work");
  const k = keyOf(query);
  const found = (k ? works.filter((w) => [w.name, ...(w.aliases ?? [])].some((n) => keyOf(n).includes(k))) : works).filter(
    (w) => !selected.has(w.name),
  );
  const toggle = (name: string) => {
    const next = new Set(selected);
    if (next.has(name)) next.delete(name);
    else if (next.size < max) next.add(name);
    onChange(next);
  };
  const missing = query.trim().slice(0, 30);

  async function request() {
    const { error: e } = await browserClient().from("work_requests").insert({ name: missing });
    if (e && e.code !== "23505") {
      toast.show({ message: e.message.includes("10번") ? "요청은 하루에 10번까지 할 수 있어요" : "요청하지 못했어요. 잠시 뒤 다시 해 주세요" });
      return;
    }
    setRequested(missing);
  }

  return (
    <div className={styles.wrap} role="group" aria-label={label}>
      {selected.size ? (
        <ul className={styles.chips} aria-label="고른 작품">
          {[...selected].map((n) => (
            <li key={n}>
              <button type="button" className={`${styles.chip} ${styles.on}`} onClick={() => toggle(n)} aria-label={`${n} 빼기`}>
                {n}
                <CloseIcon />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <SearchField label={`${label} 찾기`} placeholder="예: 하이큐, 먼작귀, 전독시" value={query} onChange={setQuery} />
      {found.length ? (
        <ul ref={rowRef} className={`${styles.chips} ${styles.row}`} aria-label="작품 목록">
          {found.map((w) => (
            <li key={w.name}>
              <button type="button" className={styles.chip} onClick={() => toggle(w.name)} disabled={selected.size >= max}>
                {w.name}
              </button>
            </li>
          ))}
        </ul>
      ) : k ? (
        requested === missing ? (
          <FormNotice>‘{missing}’ 추가를 요청했어요. 확인하고 목록에 넣으면 고를 수 있어요.</FormNotice>
        ) : (
          <div className={styles.missing}>
            <span>‘{missing}’ 작품이 아직 없어요</span>
            <Button variant="secondary" size="sm" iconStart={<PlusIcon />} onPress={request}>
              추가 요청
            </Button>
          </div>
        )
      ) : null}
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
