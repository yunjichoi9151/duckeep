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
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
            e.preventDefault();
            add(draft);
          }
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
