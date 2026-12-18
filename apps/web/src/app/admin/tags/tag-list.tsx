"use client";

// 태그 목록: 종류 탭 + 이름 찾기 → 한 줄씩(이름 · 정보 · 수정하기). 수정하기를 누른 줄만 양식을 연다.
import { useMemo, useState } from "react";
import { Button, SearchField, SegmentedControl, TextButton } from "@otbon/react";
import { TAG_KIND_LABEL, type TagKind } from "@duckeep/shared";
import { PlusIcon } from "@/components/icons";
import type { AdminTag } from "@/lib/admin-data";
import { NewTagForm, TagForm } from "./tag-form";
import styles from "./tag-list.module.css";

type Option = { id: number; name: string };
const ORDER: TagKind[] = ["work", "character", "brand", "other"];
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, "");

export function TagList({ tags, works, allTags }: { tags: AdminTag[]; works: Option[]; allTags: Option[] }) {
  const count = (k: TagKind) => tags.filter((t) => t.kind === k).length;
  // 정리할 태그가 있으면 그 탭부터 연다
  const [kind, setKind] = useState<TagKind>(count("other") ? "other" : "work");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<number | "new" | null>(null);
  const workName = useMemo(() => new Map(works.map((w) => [w.id, w.name])), [works]);

  const q = norm(query);
  const list = tags.filter((t) => (q ? norm(t.name).includes(q) || t.aliases.some((a) => norm(a).includes(q)) : t.kind === kind));
  const tabs = ORDER.filter((k) => k !== "other" || count("other")).map((k) => ({
    id: k,
    label: `${k === "other" ? "정리 필요" : TAG_KIND_LABEL[k]} ${count(k)}`,
  }));

  return (
    <div className={styles.wrap}>
      <div className={styles.tools}>
        <SearchField label="태그 찾기" placeholder="이름이나 다른 표기" value={query} onChange={setQuery} onClear={() => setQuery("")} className={styles.search} />
        <Button size="sm" iconStart={<PlusIcon />} variant={open === "new" ? "secondary" : "primary"} onPress={() => setOpen(open === "new" ? null : "new")}>
          {open === "new" ? "닫기" : "새 태그"}
        </Button>
      </div>
      {open === "new" ? <NewTagForm works={works} allTags={allTags} /> : null}
      {q ? null : <SegmentedControl label="태그 종류" items={tabs} value={kind} onChange={(v) => setKind(v as TagKind)} size="sm" isFitContent />}

      {list.length ? (
        <ul className={styles.list}>
          {list.map((t) => {
            const meta = [
              q ? (t.kind === "other" ? "정리 필요" : TAG_KIND_LABEL[t.kind]) : null,
              t.kind === "character" ? (t.work_id ? workName.get(t.work_id) : "작품 없음") : null,
              t.aliases.length ? `다른 표기 ${t.aliases.join(", ")}` : null,
              t.postCount ? `게시물 ${t.postCount}` : null,
              t.byMember ? "회원이 추가" : null,
            ].filter(Boolean);
            const editing = open === t.id;
            return (
              <li key={t.id} className={styles.item}>
                <div className={styles.row}>
                  <div className={styles.text}>
                    <span className={styles.name}>{t.name}</span>
                    {meta.length ? <span className={styles.meta}>{meta.join(" · ")}</span> : null}
                  </div>
                  <TextButton size="sm" variant="neutral" onPress={() => setOpen(editing ? null : t.id)}>
                    {editing ? "닫기" : "수정하기"}
                  </TextButton>
                </div>
                {editing ? <TagForm key={`${t.id}-${t.kind}-${t.work_id}`} tag={t} works={works} allTags={allTags} /> : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={styles.empty}>{q ? "찾는 태그가 없어요" : "아직 없어요"}</p>
      )}
    </div>
  );
}
