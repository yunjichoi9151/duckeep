"use client";

// 작품 태그 고르기(일정 올리기·굿즈 자랑 공용). 관심 작품 고르기 창과 같은 방식:
// 위에 고른 작품(초록, ×로 빼기) → 검색칸 → 작품 목록(이름·같은 말로 찾기). 작품 제목만 고른다.
import { useState } from "react";
import { SearchField } from "@otbon/react";
import { CloseIcon } from "@/components/icons";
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
  help,
}: {
  label: string;
  tags: WorkTagOption[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  max?: number;
  error?: string;
  help?: string;
}) {
  const [query, setQuery] = useState("");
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

  return (
    <div className={styles.wrap} role="group" aria-label={label}>
      <span className={styles.label}>{label}</span>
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
      <SearchField label={`${label} 찾기`} placeholder="작품 이름이나 줄임말" value={query} onChange={setQuery} />
      {found.length ? (
        <ul className={`${styles.chips} ${styles.list}`} aria-label="작품 목록">
          {found.map((w) => (
            <li key={w.name}>
              <button type="button" className={styles.chip} onClick={() => toggle(w.name)} disabled={selected.size >= max}>
                {w.name}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>{k ? `‘${query.trim()}’ 작품이 목록에 없어요.` : "고를 수 있는 작품을 모두 골랐어요."}</p>
      )}
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : help ? (
        <p className={styles.help}>{help}</p>
      ) : null}
    </div>
  );
}
