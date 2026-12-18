"use client";

// "이 굿즈 찾아보기": 사진 속 굿즈마다 한 줄. 누르면 아래에서 창이 올라와
// 검색 단어를 칩으로 보여 준다. 결과가 없으면 칩을 빼서 넓혀 찾는다(정확한 검색어 하나를 맞히기 어려워서).
//   메루카링(일본 메루카리 직구): AI가 옮긴 일본어 단어(작품 → 캐릭터 → 종류 → 특징 순)
//   번개장터(국내 중고): 글쓴이가 적은 한국어 이름의 단어
import { useState } from "react";
import { BottomSheet, Button } from "@otbon/react";
import { bunjangSearchUrl, mercaringSearchUrl } from "@duckeep/shared";
import { ChevronRightIcon, ExternalIcon } from "@/components/icons";
import styles from "./brag.module.css";

export type FinderItem = { ko: string; ja: string[]; jaKo: string[] };

export function GoodsFinder({ items }: { items: FinderItem[] }) {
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
        {item ? <FinderSheet key={item.ko} item={item} /> : null}
      </BottomSheet>
    </section>
  );
}

function FinderSheet({ item }: { item: FinderItem }) {
  const koWords = item.ko.split(/\s+/).filter(Boolean);
  const [ja, setJa] = useState<boolean[]>(() => item.ja.map(() => true));
  const [ko, setKo] = useState<boolean[]>(() => koWords.map(() => true));
  const jaQuery = item.ja.filter((_, i) => ja[i]).join(" ");
  const koQuery = koWords.filter((_, i) => ko[i]).join(" ");
  return (
    <div className={styles.finder}>
      <p className={styles.finderHint}>결과가 적으면 단어를 눌러 빼고 넓혀 찾아보세요. 같은 굿즈인지 사진으로 꼭 확인해 주세요.</p>
      {item.ja.length ? (
        <div className={styles.finderBlock}>
          <span className={styles.finderLabel}>메루카링 · 일본 메루카리 직구</span>
          <Words words={item.ja} glosses={item.jaKo} on={ja} onChange={setJa} lang="ja" />
          <Button href={mercaringSearchUrl(jaQuery)} isExternal variant="primary" isFullWidth iconEnd={<ExternalIcon />}>
            메루카링에서 찾기
          </Button>
        </div>
      ) : null}
      <div className={styles.finderBlock}>
        <span className={styles.finderLabel}>번개장터 · 국내 중고</span>
        <Words words={koWords} on={ko} onChange={setKo} />
        <Button href={bunjangSearchUrl(koQuery)} isExternal variant="secondary" isFullWidth iconEnd={<ExternalIcon />}>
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
