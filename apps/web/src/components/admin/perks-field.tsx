"use client";

// 관리자 일정 편집의 특전 칸: "조건"과 "받는 것"을 한 줄씩. 단계가 여러 개면 줄을 더한다.
// (예: MD 5만 원 이상 → 북마크 1종 / MD 10만 원 이상 → 포스터 1종)
import { useId, useState } from "react";
import { Button, IconButton, TextField } from "@otbon/react";
import { CloseIcon, PlusIcon } from "@/components/icons";
import { PERK_MAX, PERK_TEXT_MAX, type Perk } from "@/lib/perks";
import formStyles from "@/components/form/form.module.css";
import styles from "./perks-field.module.css";

export function PerksField({ name, defaultPerks, hideHelp = false }: { name: string; defaultPerks: Perk[]; hideHelp?: boolean }) {
  const [rows, setRows] = useState<Perk[]>(defaultPerks.length ? defaultPerks : []);
  const id = useId();
  const set = (i: number, key: keyof Perk, v: string) => setRows((prev) => prev.map((r, j) => (j === i ? { ...r, [key]: v } : r)));

  return (
    <div className={formStyles.field}>
      <span className={formStyles.label} id={`${id}-label`}>
        특전 (선택)
      </span>
      <input type="hidden" name={name} value={JSON.stringify(rows.filter((r) => r.reward.trim()))} />
      {rows.length ? (
        <ol className={styles.rows} aria-labelledby={`${id}-label`}>
          {rows.map((r, i) => (
            <li key={i} className={styles.row}>
              <TextField
                label="조건"
                value={r.condition}
                onChange={(v) => set(i, "condition", v)}
                placeholder="MD 5만 원 이상 구매"
                maxLength={PERK_TEXT_MAX}
                className={styles.cell}
              />
              <TextField
                label="받는 것"
                value={r.reward}
                onChange={(v) => set(i, "reward", v)}
                placeholder="랜덤 클리어 북마크 1종"
                maxLength={PERK_TEXT_MAX}
                className={styles.cell}
              />
              <span className={styles.remove}>
                <IconButton
                  icon={<CloseIcon />}
                  accessibilityLabel={`${i + 1}번째 특전 빼기`}
                  variant="ghost"
                  size="sm"
                  onPress={() => setRows((prev) => prev.filter((_, j) => j !== i))}
                />
              </span>
            </li>
          ))}
        </ol>
      ) : null}
      {rows.length < PERK_MAX ? (
        <div className={formStyles.row}>
          <Button variant="outline" size="sm" iconStart={<PlusIcon />} onPress={() => setRows((prev) => [...prev, { condition: "", reward: "" }])}>
            특전 추가
          </Button>
        </div>
      ) : null}
      {hideHelp ? null : <p className={formStyles.help}>조건 없이 모두 받는 특전이면 조건 칸을 비워 두세요. 금액별로 다르면 줄을 나눠 적어요.</p>}
    </div>
  );
}
