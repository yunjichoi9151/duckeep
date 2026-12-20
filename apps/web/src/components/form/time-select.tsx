"use client";

import { useId, useState } from "react";
import { Select } from "@otbon/react";
import styles from "./time-select.module.css";

// 시각 고르기: "시"와 "분" 두 목록. 오전/오후를 따로 고르거나 숫자를 칠 필요 없이 두 번 눌러 끝낸다.
// 시 목록은 "오전 10시 · 오후 2시"처럼 오전/오후를 붙여 하루 24개, 분은 10분 간격(포스터에서 읽어 온 10분 단위가 아닌 값도 그대로 보여 준다).
// 값은 'HH:mm'(24시간). 시를 "선택 안 함"으로 두면 시각이 비워진다(하루 종일).

const HOURS = Array.from({ length: 24 }, (_, h) => ({
  value: String(h).padStart(2, "0"),
  label: `${h < 12 ? "오전" : "오후"} ${h % 12 === 0 ? 12 : h % 12}시`,
}));

type Props = {
  label: string;
  name: string;
  value: string | null;
  onChange: (value: string | null) => void;
  minuteStep?: number;
  errorMessage?: string;
};

export function TimeSelect({ label, name, value, onChange, minuteStep = 10, errorMessage }: Props) {
  const labelId = useId();
  const [hour, savedMinute] = value ? value.split(":") : [null, null];
  // 시보다 분을 먼저 골라도 기억해 두었다가 시를 고르면 함께 쓴다
  const [pendingMinute, setPendingMinute] = useState<string | null>(null);
  const minute = savedMinute ?? pendingMinute;
  const minutes = Array.from({ length: 60 / minuteStep }, (_, i) => String(i * minuteStep).padStart(2, "0"));
  if (minute && !minutes.includes(minute)) {
    minutes.push(minute);
    minutes.sort();
  }

  return (
    <div className={styles.field} role="group" aria-labelledby={labelId}>
      <span id={labelId} className={styles.label}>
        {label}
      </span>
      <div className={styles.row}>
        <Select
          label={`${label} 시`}
          isLabelHidden
          options={HOURS}
          value={hour}
          placeholder="시"
          allowEmpty
          onChange={(h) => {
            if (!h) setPendingMinute(null);
            onChange(h ? `${h}:${minute ?? "00"}` : null);
          }}
          isInvalid={!!errorMessage}
        />
        <Select
          label={`${label} 분`}
          isLabelHidden
          options={minutes.map((m) => ({ value: m, label: `${m}분` }))}
          value={minute}
          placeholder="분"
          onChange={(m) => {
            if (!m) return;
            setPendingMinute(m);
            if (hour) onChange(`${hour}:${m}`);
          }}
          isInvalid={!!errorMessage}
        />
      </div>
      <input type="hidden" name={name} value={value ?? ""} />
      {errorMessage ? <p className={styles.error}>{errorMessage}</p> : null}
    </div>
  );
}
