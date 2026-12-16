"use client";

// 관심 작품 고르기: 아래에서 올라오는 시트에서 작품 제목(치이카와·하이큐…)을 눌러 바로 등록·해제한다.
// 캐릭터처럼 작품 아래 단계는 고르지 않는다. 등록은 이 기기에 저장되고, 로그인하면 계정과 맞춘다.
import { useState } from "react";
import { BottomSheet, Button } from "@otbon/react";
import { PlusIcon, StarIcon } from "@/components/icons";
import { track } from "@/components/post/track";
import { favoriteTags } from "@/lib/saved";
import styles from "./favorite-picker.module.css";

export type FandomTag = { name: string; kind: "work" | "character" | string; work: string | null };

function Chip({ name }: { name: string }) {
  const on = !!favoriteTags.useHas(name);
  return (
    <button
      type="button"
      className={`${styles.chip} ${on ? styles.on : ""}`}
      aria-pressed={on}
      onClick={() => {
        const now = favoriteTags.toggle({ id: name, kind: "work" });
        if (now) track({ kind: "favorite", tag: name });
      }}
    >
      <StarIcon filled={on} />
      {name}
    </button>
  );
}

/** trigger: 시트를 여는 버튼 모양. chip이면 칩 줄 끝에 붙는 작은 칩 */
export function FavoritePicker({ tags, label = "관심 작품 고르기", trigger = "button" }: { tags: FandomTag[]; label?: string; trigger?: "button" | "chip" }) {
  const [open, setOpen] = useState(false);
  const works = tags.filter((t) => t.kind === "work");
  return (
    <>
      {trigger === "chip" ? (
        <button type="button" className={styles.addChip} onClick={() => setOpen(true)}>
          <PlusIcon />
          {label}
        </button>
      ) : (
        <Button variant="outline" size="sm" iconStart={<PlusIcon />} onPress={() => setOpen(true)}>
          {label}
        </Button>
      )}
      <BottomSheet isOpen={open} onOpenChange={setOpen} title="관심 작품 고르기" showClose footer={<Button isFullWidth onPress={() => setOpen(false)}>다 골랐어요</Button>}>
        <p className={styles.help}>고른 작품의 일정은 홈에서 먼저 보여 드려요. 로그인하고 알림을 켜면 그 작품에 새 일정이 올라올 때와 일정이 열리는 날 알려 드려요.</p>
        {works.length ? (
          <div className={styles.chars}>
            {works.map((w) => (
              <Chip key={w.name} name={w.name} />
            ))}
          </div>
        ) : (
          <p className={styles.help}>아직 고를 수 있는 작품이 없어요.</p>
        )}
      </BottomSheet>
    </>
  );
}
