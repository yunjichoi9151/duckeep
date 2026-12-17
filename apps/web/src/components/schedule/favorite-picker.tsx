"use client";

// 관심 작품 고르기: 아래에서 올라오는 시트. 작품 목록이 쭉 보이고 위에서 검색할 수 있다(같은 말·줄임말도 찾는다).
// 목록에 없는 작품은 "추가 요청": 내 관심 작품에는 바로 들어가고(이름으로 저장), 모두에게 보이는 작품은 운영자가 확인하고 만든다.
// 작품 제목만 고른다(캐릭터는 고르지 않음). 등록은 이 기기에 저장되고, 로그인하면 계정과 맞춘다.
import { useState } from "react";
import Link from "next/link";
import { BottomSheet, Button, SearchField, TextButton, toast } from "@otbon/react";
import { PlusIcon, StarIcon } from "@/components/icons";
import { browserClient, useMember } from "@/components/member/use-member";
import { track } from "@/components/post/track";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import { favoriteTags } from "@/lib/saved";
import styles from "./favorite-picker.module.css";

export type FandomTag = { name: string; kind: "work" | "character" | string; work: string | null; aliases?: string[] };

const norm = (s: string) => s.toLowerCase().replace(/[\s·:!！?？~\-_.,'"「」『』]/g, "");

function Chip({ name, pending = false }: { name: string; pending?: boolean }) {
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
      {pending ? <span className={styles.pending}>확인 중</span> : null}
    </button>
  );
}

/** 찾는 작품이 없을 때: 추가 요청 + 내 관심 작품에 바로 넣기 */
function RequestWork({ name }: { name: string }) {
  const { ready, userId } = useMember();
  const [busy, setBusy] = useState(false);
  const label = name.trim().slice(0, 30);
  if (!MEMBERS_ENABLED || !label) return null;
  if (ready && !userId) {
    return (
      <p className={`${styles.request} ${styles.requestText}`}>
        찾는 작품이 없나요?{" "}
        <Link href={`/login?next=${encodeURIComponent(typeof location === "undefined" ? "/" : location.pathname)}`} className={styles.requestLink}>
          로그인
        </Link>
        하면 ‘{label}’ 추가를 요청할 수 있어요.
      </p>
    );
  }
  return (
    <div className={styles.request}>
      <span>찾는 작품이 없나요? 확인하고 목록에 넣어 드릴게요.</span>
      <Button
        variant="secondary"
        size="sm"
        iconStart={<PlusIcon />}
        isPending={busy}
        onPress={async () => {
          setBusy(true);
          const { error } = await browserClient().from("work_requests").insert({ name: label });
          setBusy(false);
          // 이미 요청한 이름(중복)이면 그냥 관심 작품에만 넣는다
          if (error && error.code !== "23505") {
            toast.show({ message: error.message.includes("10번") ? "요청은 하루에 10번까지 할 수 있어요" : "요청하지 못했어요. 잠시 뒤 다시 해 주세요" });
            return;
          }
          if (!favoriteTags.getAll().some((f) => f.id === label)) favoriteTags.toggle({ id: label, kind: "work" });
          toast.show({ message: `‘${label}’ 추가를 요청했어요. 관심 작품에도 넣어 뒀어요`, icon: "success" });
        }}
      >
        ‘{label}’ 추가 요청
      </Button>
    </div>
  );
}

/** trigger: 시트를 여는 버튼 모양. chip이면 칩 줄 끝에 붙는 작은 칩, text면 글자 버튼 */
export function FavoritePicker({ tags, label = "관심 작품 고르기", trigger = "button" }: { tags: FandomTag[]; label?: string; trigger?: "button" | "chip" | "text" }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const favorites = favoriteTags.useList();
  const works = tags.filter((t) => t.kind === "work");
  const known = new Set(works.map((w) => w.name));
  const q = norm(query);
  const matches = q ? works.filter((w) => [w.name, ...(w.aliases ?? [])].some((n) => norm(n).includes(q))) : works;
  const exact = q && works.some((w) => [w.name, ...(w.aliases ?? [])].some((n) => norm(n) === q));
  // 고른 것: 목록에 있는 작품 + 요청해서 확인 중인 작품
  const picked = favorites.filter((f) => f.kind === "work").map((f) => f.id);

  return (
    <>
      {trigger === "text" ? (
        <TextButton size="sm" onPress={() => setOpen(true)}>
          {label}
        </TextButton>
      ) : trigger === "chip" ? (
        <button type="button" className={styles.addChip} onClick={() => setOpen(true)}>
          <PlusIcon />
          {label}
        </button>
      ) : (
        <Button variant="outline" size="sm" iconStart={<PlusIcon />} onPress={() => setOpen(true)}>
          {label}
        </Button>
      )}
      <BottomSheet
        isOpen={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) setQuery("");
        }}
        title="관심 작품 고르기"
        showClose
        footer={<Button isFullWidth onPress={() => setOpen(false)}>다 골랐어요</Button>}
      >
        <p className={styles.help}>고른 작품의 일정은 홈에서 먼저 보여 드려요. 로그인하고 알림을 켜면 새 일정이 올라올 때와 일정이 열리는 날 알려 드려요.</p>
        <SearchField label="작품 찾기" placeholder="작품 이름이나 줄임말" value={query} onChange={setQuery} className={styles.search} />

        {!q && picked.length ? (
          <section className={styles.block} aria-label="고른 작품">
            <h3 className={styles.blockTitle}>고른 작품 {picked.length}</h3>
            <div className={styles.chars}>
              {picked.map((n) => (
                <Chip key={n} name={n} pending={!known.has(n)} />
              ))}
            </div>
          </section>
        ) : null}

        <section className={styles.block} aria-label={q ? "찾은 작품" : "모든 작품"}>
          <h3 className={styles.blockTitle}>{q ? `찾은 작품 ${matches.length}` : `모든 작품 ${works.length}`}</h3>
          {matches.length ? (
            <div className={styles.chars}>
              {matches.map((w) => (
                <Chip key={w.name} name={w.name} />
              ))}
            </div>
          ) : (
            <p className={styles.empty}>‘{query.trim()}’ 작품은 아직 없어요.</p>
          )}
        </section>

        {q && !exact ? <RequestWork name={query} /> : null}
      </BottomSheet>
    </>
  );
}
