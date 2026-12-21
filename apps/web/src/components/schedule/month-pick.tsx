"use client";

// 날짜가 아직 월까지만(또는 연도까지만) 정해진 일정의 연·월 고르기("2027년 3월 판매 예정", "2027년 판매 예정").
// 고른 값은 name="month"("2027-03")로, 월까지만이라는 표시는 name="month_only"로 보낸다. 서버가 그달 1일로 저장한다.
import { Select } from "@otbon/react";
import { useSeoulToday } from "@/lib/use-seoul-today";
import formStyles from "@/components/form/form.module.css";

// "00"은 몇 월인지 모를 때(연도만 정해짐)
const MONTHS = [{ value: "00", label: "월 미정" }, ...Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1).padStart(2, "0"), label: `${i + 1}월` }))];

// 연도도 모를 때("발매 시기 미정")는 9999년 "월 미정"으로 보낸다(서버가 연도만 정해진 일정과 같은 모양으로 저장)
const UNDATED = "9999";

export function MonthPick({
  value,
  onChange,
  error,
  allowUndated = false,
  what = "판매",
}: {
  value: string | null;
  onChange: (v: string | null) => void;
  error?: string;
  /** "연도 미정"을 고를 수 있는지(운영자만) */
  allowUndated?: boolean;
  /** 칸 이름 앞말: "판매 연도"·"개봉 연도"·"방영 연도", 행사·기타는 그냥 "연도" */
  what?: string;
}) {
  const today = useSeoulToday();
  // "연도 미정"(9999)인 일정을 고칠 때 그 값을 올해로 삼으면 9999년이 두 번 들어가 화면이 깨졌다(서버에서는 오늘 날짜를 아직 모른다)
  const valueYear = value && !value.startsWith(UNDATED) ? value : null;
  const thisYear = Number((today ?? valueYear ?? "2026").slice(0, 4));
  const picked = valueYear ? Number(valueYear.slice(0, 4)) : null;
  // 올해부터 3년(고칠 때 예전 해가 들어 있으면 그 해도)
  const years = [...new Set([...(picked && picked < thisYear ? [picked] : []), thisYear, thisYear + 1, thisYear + 2])].map((y) => ({
    value: String(y),
    label: `${y}년`,
  }));
  if (allowUndated || value?.startsWith(UNDATED)) years.push({ value: UNDATED, label: "연도 미정" });
  const year = value?.slice(0, 4) ?? null;
  const month = value?.slice(5, 7) ?? null;
  const set = (y: string | null, m: string | null) => onChange(y && m ? `${y}-${m}` : y || m ? `${y ?? ""}-${m ?? ""}` : null);
  const complete = !!value && /^\d{4}-\d{2}$/.test(value);
  const undated = year === UNDATED;
  return (
    <>
      <input type="hidden" name="month_only" value="1" />
      <input type="hidden" name="month" value={complete ? value : ""} />
      <div className={formStyles.split}>
        <Select
          label={`${what ? `${what} ` : ""}연도`}
          options={years}
          value={year || null}
          onChange={(y) => set(y, y === UNDATED ? "00" : month === "00" && undated ? null : month || null)}
          isInvalid={!!error}
          errorMessage={undated ? error : undefined}
        />
        {undated ? null : (
          <Select label={`${what ? `${what} ` : ""}월`} options={MONTHS} value={month || null} onChange={(m) => set(year || null, m)} isInvalid={!!error} errorMessage={error} />
        )}
      </div>
    </>
  );
}
