"use client";

// 작품 태그 고르기(일정·굿즈 자랑·추천템 공용).
// 고른 작품(진한 초록, ×로 빼기) → 검색칸 → 작품 목록 한 줄(옆으로 넘기기, 마우스로 끌기). 이름·줄임말로 찾는다.
// 찾는 작품이 없으면 그 이름으로 바로 더하고 고른다(승인 없이. 운영자는 관리 > 태그에서 나중에 다듬는다).
// 검색칸에서 엔터: 폼을 저장하지 않고, 맞는 작품 첫 번째(이름이 똑같으면 그 작품)를 고른다. 없으면 그 이름으로 작품을 더한다.
// 고르면 검색칸을 비운다. "아직 없어요"는 입력을 멈추고 잠깐 뒤에만 보여 준다(한글 조합 중 ㅊ·치 같은 글자마다 깜빡이지 않게).
import { useEffect, useRef, useState } from "react";
import { Button, SearchField, toast } from "@otbon/react";
import { addWorkTag } from "@/app/works/actions";
import { CloseIcon, PlusIcon } from "@/components/icons";
import { useDragScroll } from "@/lib/use-drag-scroll";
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
  // 이 화면에서 새로 더한 작품(목록은 서버에서 미리 받아 온 것이라 여기 덧붙인다)
  const [added, setAdded] = useState<WorkTagOption[]>([]);
  const [adding, setAdding] = useState(false);
  // 입력이 멈춘 뒤의 검색어(없음 안내용)
  const [settled, setSettled] = useState("");
  useEffect(() => {
    const t = window.setTimeout(() => setSettled(query), 600);
    return () => window.clearTimeout(t);
  }, [query]);
  const rowRef = useRef<HTMLUListElement>(null);
  useDragScroll(rowRef);
  const works = [...tags.filter((t) => t.kind === "work"), ...added.filter((a) => !tags.some((t) => t.name === a.name))];
  const k = keyOf(query);
  const matches = k ? works.filter((w) => [w.name, ...(w.aliases ?? [])].some((n) => keyOf(n).includes(k))) : works;
  const found = matches.filter((w) => !selected.has(w.name));
  // 이름이 맞는 작품이 하나도 없고(이미 고른 것 포함), 입력이 멈췄고, 두 글자 이상일 때만 "없어요"
  const showMissing = !!k && !matches.length && settled === query && k.length >= 2;
  const toggle = (name: string) => {
    const next = new Set(selected);
    if (next.has(name)) next.delete(name);
    else if (next.size < max) {
      next.add(name);
      setQuery(""); // 골랐으면 검색칸을 비워 다음 작품을 바로 찾게
    }
    onChange(next);
  };
  const missing = query.trim().slice(0, 30);

  /** 검색칸 엔터: 맞는 작품을 고르거나, 없으면 더한다 */
  function pickFromEnter() {
    if (!k) return;
    const exact = found.find((w) => [w.name, ...(w.aliases ?? [])].some((n) => keyOf(n) === k));
    const first = exact ?? found[0];
    if (first) {
      if (selected.size < max) toggle(first.name);
      return;
    }
    if (!matches.length && k.length >= 2 && !adding && selected.size < max) void add();
  }

  async function add() {
    setAdding(true);
    const res = await addWorkTag(missing);
    setAdding(false);
    if (!res.ok) {
      toast.show({ message: res.message, icon: "error" });
      return;
    }
    if (!works.some((w) => w.name === res.name)) setAdded((a) => [...a, { name: res.name, kind: "work" }]);
    if (!selected.has(res.name) && selected.size < max) onChange(new Set(selected).add(res.name));
    setQuery("");
    toast.show({ message: res.created ? `‘${res.name}’ 작품을 더했어요` : `‘${res.name}’ 작품을 골랐어요`, icon: "success" });
  }

  return (
    <div
      className={styles.wrap}
      role="group"
      aria-label={label}
      onKeyDown={(e) => {
        // 한글 조합 중 엔터(조합을 끝내는 엔터)는 그대로 둔다
        if (e.key !== "Enter" || e.nativeEvent.isComposing || e.keyCode === 229) return;
        if (!(e.target instanceof HTMLInputElement)) return;
        e.preventDefault();
        pickFromEnter();
      }}
    >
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
      <SearchField label={`${label} 찾기`} placeholder="작품 이름이나 줄임말로 찾기" value={query} onChange={setQuery} />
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
      ) : showMissing ? (
        <div className={styles.missing}>
          <span>‘{missing}’ 작품이 아직 없어요</span>
          <Button variant="secondary" size="sm" iconStart={<PlusIcon />} onPress={add} isPending={adding} isDisabled={selected.size >= max}>
            작품 추가
          </Button>
        </div>
      ) : null}
      {/* "작품을 골라 주세요" 같은 오류는 하나라도 고르면 바로 숨긴다 */}
      {error && !selected.size ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
