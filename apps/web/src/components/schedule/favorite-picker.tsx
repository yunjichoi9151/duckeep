"use client";

// 최애 고르기: 아래에서 올라오는 시트에서 작품·캐릭터를 눌러 바로 등록·해제한다.
// 작품 아래에 그 작품의 캐릭터를 묶어 보여 준다. 등록은 이 기기에 저장되고, 로그인하면 계정과 맞춘다.
import { useState } from "react";
import { BottomSheet, Button } from "@otbon/react";
import { PlusIcon, StarIcon } from "@/components/icons";
import { track } from "@/components/post/track";
import { favoriteTags } from "@/lib/saved";
import styles from "./favorite-picker.module.css";

export type FandomTag = { name: string; kind: "work" | "character" | string; work: string | null };

function Chip({ name, kind }: { name: string; kind: "work" | "character" }) {
  const on = !!favoriteTags.useHas(name);
  return (
    <button
      type="button"
      className={`${styles.chip} ${on ? styles.on : ""}`}
      aria-pressed={on}
      onClick={() => {
        const now = favoriteTags.toggle({ id: name, kind });
        if (now) track({ kind: "favorite", tag: name });
      }}
    >
      <StarIcon filled={on} />
      {name}
    </button>
  );
}

export function FavoritePicker({ tags, label = "최애 고르기", size = "sm" }: { tags: FandomTag[]; label?: string; size?: "sm" | "md" }) {
  const [open, setOpen] = useState(false);
  const works = tags.filter((t) => t.kind === "work");
  const loose = tags.filter((t) => t.kind === "character" && (!t.work || !works.some((w) => w.name === t.work)));
  return (
    <>
      <Button variant="outline" size={size} iconStart={<PlusIcon />} onPress={() => setOpen(true)}>
        {label}
      </Button>
      <BottomSheet isOpen={open} onOpenChange={setOpen} title="최애 고르기" showClose footer={<Button isFullWidth onPress={() => setOpen(false)}>다 골랐어요</Button>}>
        <p className={styles.help}>고른 최애의 일정을 먼저 보여 드려요. 로그인하면 새 일정과 오늘 일정을 알림으로도 받아요.</p>
        <ul className={styles.groups}>
          {works.map((w) => {
            const chars = tags.filter((t) => t.kind === "character" && t.work === w.name);
            return (
              <li key={w.name} className={styles.group}>
                <Chip name={w.name} kind="work" />
                {chars.length ? (
                  <div className={styles.chars}>
                    {chars.map((c) => (
                      <Chip key={c.name} name={c.name} kind="character" />
                    ))}
                  </div>
                ) : null}
              </li>
            );
          })}
          {loose.length ? (
            <li className={styles.group}>
              <div className={styles.chars}>
                {loose.map((c) => (
                  <Chip key={c.name} name={c.name} kind="character" />
                ))}
              </div>
            </li>
          ) : null}
        </ul>
        {!tags.length ? <p className={styles.help}>아직 고를 수 있는 작품이 없어요.</p> : null}
      </BottomSheet>
    </>
  );
}
