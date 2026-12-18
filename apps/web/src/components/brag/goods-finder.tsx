"use client";

// "이 굿즈 찾아보기": 사진 속 굿즈마다 한 줄. 누르면 아래에서 창이 올라와
// 검색 단어를 칩으로 보여 준다. 결과가 없으면 칩을 빼서 넓혀 찾는다(정확한 검색어 하나를 맞히기 어려워서).
//   메루카링(일본 메루카리 직구): AI가 옮긴 일본어 단어(작품 → 캐릭터 → 종류 → 특징 순)
//   번개장터(국내 중고): 글쓴이가 적은 한국어 이름의 단어
// 글쓴이에게는 "단어 고치기"가 보여, 일본어 단어를 빼거나 한국어로 적어 더할 수 있다(한국어는 AI가 일본어로 옮긴다).
// 버튼을 누르면 어느 곳(메루카링·번개장터)을 눌렀는지 기록한다(통계 → 굿즈 찾아보기 클릭).
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BottomSheet, Button, TextButton, TextField, toast } from "@otbon/react";
import { bunjangSearchUrl, mercaringSearchUrl } from "@duckeep/shared";
import { saveGoodsWords, translateWordForBrag } from "@/app/goods/actions";
import { ChevronRightIcon, CloseIcon, ExternalIcon } from "@/components/icons";
import { useMember } from "@/components/member/use-member";
import { track } from "@/components/post/track";
import styles from "./brag.module.css";

export type FinderItem = { ko: string; ja: string[]; jaKo: string[] };

export function GoodsFinder({ items, bragId, authorId }: { items: FinderItem[]; bragId: number; authorId: string }) {
  const { userId } = useMember();
  const [open, setOpen] = useState<number | null>(null);
  const item = open != null ? items[open] : null;
  return (
    <section className={styles.find} aria-labelledby="brag-find">
      <h2 id="brag-find" className={styles.findTitle}>
        이 굿즈 찾아보기
      </h2>
      <ul className={styles.findList}>
        {items.map((it, i) => (
          <li key={it.ko}>
            <button type="button" className={styles.findItem} onClick={() => setOpen(i)}>
              <span>{it.ko}</span>
              <ChevronRightIcon />
            </button>
          </li>
        ))}
      </ul>
      <BottomSheet isOpen={!!item} onOpenChange={(v) => !v && setOpen(null)} title={item?.ko ?? "찾아보기"} showClose>
        {item && open != null ? (
          <FinderSheet key={`${item.ko}-${item.ja.join(" ")}`} item={item} bragId={bragId} index={open} canEdit={!!userId && userId === authorId} />
        ) : null}
      </BottomSheet>
    </section>
  );
}

function FinderSheet({ item, bragId, index, canEdit }: { item: FinderItem; bragId: number; index: number; canEdit: boolean }) {
  const koWords = item.ko.split(/\s+/).filter(Boolean);
  const [editing, setEditing] = useState(false);
  const [ja, setJa] = useState<boolean[]>(() => item.ja.map(() => true));
  const [ko, setKo] = useState<boolean[]>(() => koWords.map(() => true));
  const jaQuery = item.ja.filter((_, i) => ja[i]).join(" ");
  const koQuery = koWords.filter((_, i) => ko[i]).join(" ");
  return (
    <div className={styles.finder}>
      <p className={styles.finderHint}>결과가 적으면 단어를 눌러 빼고 넓혀 찾아보세요. 같은 굿즈인지 사진으로 꼭 확인해 주세요.</p>
      {editing ? (
        <WordEditor item={item} bragId={bragId} index={index} onDone={() => setEditing(false)} />
      ) : item.ja.length || canEdit ? (
        <div className={styles.finderBlock}>
          <div className={styles.finderHead}>
            <span className={styles.finderLabel}>메루카링 · 일본 메루카리 직구</span>
            {canEdit ? (
              <TextButton size="sm" onPress={() => setEditing(true)}>
                단어 고치기
              </TextButton>
            ) : null}
          </div>
          {item.ja.length ? (
            <>
              <Words words={item.ja} glosses={item.jaKo} on={ja} onChange={setJa} lang="ja" />
              <Button
                href={mercaringSearchUrl(jaQuery)}
                isExternal
                variant="primary"
                isFullWidth
                iconEnd={<ExternalIcon />}
                onPress={() => track({ kind: "market", bragId, market: "mercaring", query: jaQuery })}
              >
                메루카링에서 찾기
              </Button>
            </>
          ) : null}
        </div>
      ) : null}
      <div className={styles.finderBlock}>
        <span className={styles.finderLabel}>번개장터 · 국내 중고</span>
        <Words words={koWords} on={ko} onChange={setKo} />
        <Button
          href={bunjangSearchUrl(koQuery)}
          isExternal
          variant="secondary"
          isFullWidth
          iconEnd={<ExternalIcon />}
          onPress={() => track({ kind: "market", bragId, market: "bunjang", query: koQuery })}
        >
          번개장터에서 찾기
        </Button>
      </div>
    </div>
  );
}

/** 검색 단어 칩. 켜진 단어로 찾는다. 마지막 하나는 끌 수 없다 */
function Words({ words, glosses, on, onChange, lang }: { words: string[]; glosses?: string[]; on: boolean[]; onChange: (v: boolean[]) => void; lang?: string }) {
  const count = on.filter(Boolean).length;
  return (
    <div className={styles.words} role="group" aria-label="검색 단어">
      {words.map((w, i) => (
        <button
          key={`${w}-${i}`}
          type="button"
          aria-pressed={on[i]}
          aria-label={glosses?.[i] ? `${w} (${glosses[i]})` : undefined}
          className={`${styles.word} ${on[i] ? styles.wordOn : ""} ${glosses?.[i] ? styles.wordGloss : ""}`}
          disabled={on[i] && count === 1}
          onClick={() => onChange(on.map((x, j) => (j === i ? !x : x)))}
        >
          <span lang={lang}>{w}</span>
          {/* 일본어 단어 아래 한국어 뜻(어떤 단어인지 보고 빼도록) */}
          {glosses?.[i] ? <small className={styles.gloss}>{glosses[i]}</small> : null}
        </button>
      ))}
    </div>
  );
}

/** 글쓴이용: 일본어 검색 단어 빼기·더하기. 한국어로 적으면 일본어로 옮겨 더한다 */
function WordEditor({ item, bragId, index, onDone }: { item: FinderItem; bragId: number; index: number; onDone: () => void }) {
  const router = useRouter();
  const [words, setWords] = useState(() => item.ja.map((ja, i) => ({ ja, ko: item.jaKo[i] ?? "" })));
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const full = words.length >= 8;

  async function add() {
    if (!draft.trim() || full) return;
    setAdding(true);
    const res = await translateWordForBrag(bragId, draft);
    setAdding(false);
    if (!res.ok) {
      toast.show({ message: res.message, icon: "error" });
      return;
    }
    setWords((w) => [...w, { ja: res.ja, ko: res.ko }]);
    setDraft("");
  }

  async function save() {
    setSaving(true);
    const res = await saveGoodsWords(bragId, index, words);
    setSaving(false);
    if (!res.ok) {
      toast.show({ message: res.message, icon: "error" });
      return;
    }
    toast.show({ message: "검색 단어를 고쳤어요" });
    onDone();
    router.refresh();
  }

  return (
    <div className={styles.finderBlock}>
      <span className={styles.finderLabel}>메루카리 검색 단어 고치기</span>
      <ul className={styles.words} aria-label="검색 단어">
        {words.map((w, i) => (
          <li key={`${w.ja}-${i}`} className={`${styles.word} ${styles.wordOn} ${styles.wordGloss} ${styles.wordEdit}`}>
            <span lang="ja">{w.ja}</span>
            {w.ko ? <small className={styles.gloss}>{w.ko}</small> : null}
            <button
              type="button"
              className={styles.wordRemove}
              aria-label={`${w.ja} 빼기`}
              disabled={words.length === 1}
              onClick={() => setWords((all) => all.filter((_, j) => j !== i))}
            >
              <CloseIcon />
            </button>
          </li>
        ))}
      </ul>
      <form
        className={styles.wordAdd}
        onSubmit={(e) => {
          e.preventDefault();
          void add();
        }}
      >
        <TextField
          label="단어 더하기"
          placeholder={full ? "단어는 8개까지예요" : "예: ○○"}
          value={draft}
          onChange={setDraft}
          maxLength={20}
          isDisabled={full || adding}
        />
        <Button type="submit" variant="secondary" isPending={adding} isDisabled={full || !draft.trim()}>
          더하기
        </Button>
      </form>
      <div className={styles.wordActions}>
        <Button variant="secondary" onPress={onDone} isDisabled={saving}>
          취소
        </Button>
        <Button onPress={save} isPending={saving}>
          저장
        </Button>
      </div>
    </div>
  );
}
