"use client";

// 검색칸(머리글·검색 화면 공용). 포털처럼:
//   - 칸을 누르면(비어 있을 때) 최근 검색어가 아래로 펼쳐진다. 하나씩 지우거나 모두 지울 수 있다(이 기기에만 저장)
//   - 입력하면 비슷한 작품 이름(같은 말로 걸려도 작품 이름으로)이 아래에 뜬다. 일정·글 제목은 띄우지 않는다
//   - 글자가 있으면 오른쪽에 지우기(×)
//   - ↑↓로 고르고 Enter, Esc로 닫는다. 자바스크립트가 없어도 /search?q=… 로 넘어간다
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CloseIcon, SearchIcon } from "@/components/icons";
import { rememberSearch, recentSearches } from "@/lib/saved";
import type { SearchSuggestions } from "@/lib/content";
import styles from "./search-box.module.css";

const LIMIT = 8;
type Item = { text: string; kind: "work" | "recent"; sub?: string };

// 서버의 searchKey와 같은 규칙(띄어쓰기·기호 무시)
const keyOf = (s: string) => s.toLowerCase().replace(/[\s·:!！?？~\-_.,'"「」『』《》<>()]/g, "");

let suggestCache: Promise<SearchSuggestions | null> | null = null;
function loadSuggestions() {
  suggestCache ??= fetch("/api/search/suggest")
    .then((r) => (r.ok ? (r.json() as Promise<SearchSuggestions>) : null))
    .catch(() => null);
  return suggestCache;
}

function suggest(data: SearchSuggestions | null, value: string): Item[] {
  const k = keyOf(value);
  if (!data || !k) return [];
  const out: Item[] = [];
  // 작품 먼저: 이름이나 같은 말에 걸리면 작품 이름으로 띄운다(같은 말로 걸렸으면 그 말을 옆에)
  for (const w of data.works) {
    const alias = w.aliases.find((a) => keyOf(a).includes(k));
    if (keyOf(w.name).includes(k) || alias) out.push({ text: w.name, kind: "work", sub: keyOf(w.name).includes(k) ? undefined : alias });
  }
  // 시작이 맞는 것을 앞으로
  out.sort((a, b) => Number(!keyOf(a.text).startsWith(k)) - Number(!keyOf(b.text).startsWith(k)));
  return out.slice(0, LIMIT);
}

/** 입력한 글자와 같은 부분을 굵게(띄어쓰기까지 같을 때만) */
function Highlight({ text, value }: { text: string; value: string }) {
  const v = value.trim();
  const at = v ? text.toLowerCase().indexOf(v.toLowerCase()) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <b className={styles.hit}>{text.slice(at, at + v.length)}</b>
      {text.slice(at + v.length)}
    </>
  );
}

export function SearchBox({
  variant,
  defaultValue = "",
  autoFocus = false,
  className = "",
}: {
  /** header: 머리글의 알약 모양, page: 검색 화면(좁은 화면) 위의 큰 칸 */
  variant: "header" | "page";
  defaultValue?: string;
  autoFocus?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const id = useId();
  const listId = `${id}-list`;
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [data, setData] = useState<SearchSuggestions | null>(null);
  const boxRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recent = recentSearches.useList();

  // 바깥을 누르면 닫는다
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const items: Item[] = useMemo(
    () => (value.trim() ? suggest(data, value) : recent.map((r) => ({ text: r.id, kind: "recent" as const }))),
    [data, value, recent],
  );
  const showPanel = open && (items.length > 0 || !value.trim());

  const go = (q: string) => {
    const text = q.trim();
    if (!text) return;
    rememberSearch(text);
    setValue(text);
    setOpen(false);
    setActive(-1);
    router.push(`/search?q=${encodeURIComponent(text)}`);
  };

  const onFocus = () => {
    setOpen(true);
    void loadSuggestions().then(setData);
  };

  return (
    <form
      ref={boxRef}
      action="/search"
      method="get"
      role="search"
      className={`${styles.box} ${variant === "header" ? styles.header : styles.page} ${className}`}
      onSubmit={(e) => {
        e.preventDefault();
        go(active >= 0 && items[active] ? items[active].text : value);
      }}
    >
      <span className={styles.field}>
        <SearchIcon />
        <input
          ref={inputRef}
          name="q"
          type="search"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={onFocus}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && items.length) {
              e.preventDefault();
              setOpen(true);
              setActive((a) => (a + 1) % items.length);
            } else if (e.key === "ArrowUp" && items.length) {
              e.preventDefault();
              setActive((a) => (a <= 0 ? items.length - 1 : a - 1));
            } else if (e.key === "Escape") {
              setOpen(false);
              setActive(-1);
            }
          }}
          placeholder="캐릭터·작품 이름으로 찾기"
          aria-label="검색"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          autoFocus={autoFocus}
          autoComplete="off"
          enterKeyHint="search"
          maxLength={100}
          className={styles.input}
        />
        {value ? (
          <button
            type="button"
            className={styles.clear}
            aria-label="검색어 지우기"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setValue("");
              setActive(-1);
              setOpen(true);
              inputRef.current?.focus();
            }}
          >
            <CloseIcon />
          </button>
        ) : null}
      </span>

      {showPanel ? (
        <div className={styles.panel}>
          {!value.trim() ? (
            <div className={styles.panelHead}>
              <span>최근 검색어</span>
              {recent.length ? (
                <button type="button" className={styles.textButton} onClick={() => recentSearches.replaceAll([])}>
                  모두 지우기
                </button>
              ) : null}
            </div>
          ) : null}
          {items.length ? (
            <ul id={listId} role="listbox" aria-label={value.trim() ? "비슷한 검색어" : "최근 검색어"} className={styles.list}>
              {items.map((it, i) => (
                <li
                  key={`${it.kind}-${it.text}`}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  className={`${styles.option} ${i === active ? styles.active : ""}`}
                  // 누르는 순간 칸이 포커스를 잃어도 닫히지 않게
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => go(it.text)}
                  onMouseEnter={() => setActive(i)}
                >
                  <span className={styles.optionText}>
                    {it.kind === "recent" ? it.text : <Highlight text={it.text} value={value} />}
                    {it.sub ? <span className={styles.sub}>{it.sub}</span> : null}
                  </span>
                  {it.kind === "recent" ? (
                    <button
                      type="button"
                      className={styles.remove}
                      aria-label={`${it.text} 지우기`}
                      onClick={(e) => {
                        e.stopPropagation();
                        recentSearches.remove(it.text);
                      }}
                    >
                      <CloseIcon />
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.empty}>최근 검색어가 없어요.</p>
          )}
        </div>
      ) : null}
    </form>
  );
}
