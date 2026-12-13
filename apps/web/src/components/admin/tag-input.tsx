"use client";

// 태그 달기. 예전에 쓴 태그를 먼저 보여 줘서 같은 캐릭터를 다른 표기로 쓰지 않게 한다.
// 고른 태그는 숨은 입력칸(name)에 JSON 배열로 담겨 폼과 함께 저장된다.
import { useMemo, useState } from "react";
import { Button, Tag, TagGroup, TextField } from "@otbon/react";
import { PlusIcon } from "@/components/icons";
import styles from "@/components/form/form.module.css";

export function TagInput({ name, allTags, defaultTags }: { name: string; allTags: string[]; defaultTags: string[] }) {
  const [tags, setTags] = useState<string[]>(defaultTags);
  const [draft, setDraft] = useState("");

  const add = (raw: string) => {
    const names = raw
      .split(/[,，\n]/)
      .map((t) => t.trim().replace(/^#/, ""))
      .filter((t) => t && t.length <= 30);
    if (!names.length) return;
    setTags((prev) => [...new Set([...prev, ...names])].slice(0, 20));
    setDraft("");
  };

  const suggestions = useMemo(() => {
    const q = draft.trim().replace(/^#/, "").toLowerCase();
    return allTags.filter((t) => !tags.includes(t) && (!q || t.toLowerCase().includes(q))).slice(0, 10);
  }, [allTags, tags, draft]);

  return (
    <div className={styles.field}>
      <input type="hidden" name={name} value={JSON.stringify(tags)} />
      <div
        className={styles.rowEnd}
        // 캡처 단계에서 받는다. 옷본 TextField(react-aria)는 키 이벤트가 위로 올라오지 않게 막고,
        // Enter의 기본 동작(폼 저장)도 막지 않아서, 올라오는 단계(onKeyDown)로는 받을 수 없다
        onKeyDownCapture={(e) => {
          if (e.key !== "Enter" || (e.target as HTMLElement).tagName !== "INPUT") return;
          // 엔터는 언제나 막는다(안 막으면 게시물 폼이 저장된다). 한글을 치는 중에 누른 엔터는
          // 글자를 마저 붙이는 데 쓰이므로, 조합이 끝난 다음 입력칸에 남은 글자로 태그를 단다
          e.preventDefault();
          const input = e.target as HTMLInputElement;
          if (e.nativeEvent.isComposing || e.keyCode === 229) setTimeout(() => add(input.value), 0);
          else add(input.value);
        }}
      >
        <TextField
          label="태그"
          value={draft}
          onChange={setDraft}
          placeholder="캐릭터·작품 이름 (예: 우사기)"
          maxLength={60}
          className={styles.grow}
        />
        <Button variant="outline" size="md" onPress={() => add(draft)} isDisabled={!draft.trim()}>
          추가
        </Button>
      </div>
      <p className={styles.help}>엔터나 쉼표로 여러 개 넣을 수 있어요. 방문자가 이 이름으로 검색해요</p>
      {tags.length ? (
        <TagGroup label="단 태그" isLabelVisible onRemove={(keys) => setTags((prev) => prev.filter((t) => !keys.has(t)))}>
          {tags.map((t) => (
            <Tag key={t} id={t}>
              {t}
            </Tag>
          ))}
        </TagGroup>
      ) : null}
      {suggestions.length ? (
        <div className={styles.field}>
          <span className={styles.help}>예전에 쓴 태그</span>
          <div className={styles.suggestions}>
            {suggestions.map((t) => (
              <Button key={t} size="sm" variant="secondary" iconStart={<PlusIcon />} onPress={() => add(t)}>
                {t}
              </Button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
