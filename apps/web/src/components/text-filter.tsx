"use client";

// 글자로 고르는 작은 거르기("전체 | 관심 작품", "전체 | 진열 | 수납"). 고른 것은 진하고 굵게, 나머지는 흐리게.
// 칩보다 가벼워서 목록 제목 줄 오른쪽에 붙여 쓴다.
import styles from "./text-filter.module.css";

export function TextFilter<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className={styles.filter} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={o.id === value}
          className={styles.option}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
