"use client";

// 날짜가 아직 월까지만(또는 연도까지만) 정해진 판매 일정의 연·월 고르기("2027년 3월 판매 예정", "2027년 판매 예정").
// 고른 값은 name="month"("2027-03")로, 월까지만이라는 표시는 name="month_only"로 보낸다. 서버가 그달 1일로 저장한다.
import { Select } from "@otbon/react";
import { useSeoulToday } from "@/lib/use-seoul-today";
import formStyles from "@/components/form/form.module.css";

// "00"은 몇 월인지 모를 때(연도만 정해짐)
const MONTHS = [{ value: "00", label: "월 미정" }, ...Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1).padStart(2, "0"), label: `${i + 1}월` }))];

export function MonthPick({ value, onChange, error }: { value: string | null; onChange: (v: string | null) => void; error?: string }) {
  const today = useSeoulToday();
  const thisYear = Number((today ?? value ?? "2026").slice(0, 4));
  const picked = value ? Number(value.slice(0, 4)) : null;
  // 올해부터 3년(고칠 때 예전 해가 들어 있으면 그 해도)
  const years = [...new Set([...(picked && picked < thisYear ? [picked] : []), thisYear, thisYear + 1, thisYear + 2])].map((y) => ({
    value: String(y),
    label: `${y}년`,
  }));
  const year = value?.slice(0, 4) ?? null;
  const month = value?.slice(5, 7) ?? null;
  const set = (y: string | null, m: string | null) => onChange(y && m ? `${y}-${m}` : y || m ? `${y ?? ""}-${m ?? ""}` : null);
  const complete = !!value && /^\d{4}-\d{2}$/.test(value);
  return (
    <>
      <input type="hidden" name="month_only" value="1" />
      <input type="hidden" name="month" value={complete ? value : ""} />
      <div className={formStyles.split}>
        <Select label="판매 연도" options={years} value={year || null} onChange={(y) => set(y, month || null)} isInvalid={!!error} />
        <Select label="판매 월" options={MONTHS} value={month || null} onChange={(m) => set(year || null, m)} isInvalid={!!error} errorMessage={error} />
      </div>
    </>
  );
}
