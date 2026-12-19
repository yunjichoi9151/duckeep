"use client";

// 대시보드 "이용 추이": 지표(방문·게시물 조회·링크 클릭)와 기간(7·14·30일)을 골라 날짜별 막대로 본다.
// 위에는 고른 기간의 합계와 바로 앞 같은 길이 기간 대비 증감, 막대에 올리면(누르면) 그날 값이 뜬다.
// 막대는 HTML로 그려 높이가 바뀔 때 부드럽게 움직인다(움직임 줄이기 설정이면 바로 바뀐다).
import { useState } from "react";
import { SegmentedControl } from "@otbon/react";
import styles from "./trend-chart.module.css";

export type TrendDay = { date: string; visits: number; views: number; clicks: number };
type Metric = "visits" | "views" | "clicks";

const METRICS: { id: Metric; label: string }[] = [
  { id: "visits", label: "방문" },
  { id: "views", label: "게시물 조회" },
  { id: "clicks", label: "링크 클릭" },
];
const PERIODS = [7, 14, 30] as const;
const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];

/** 눈금 최댓값: 1·2·5 × 10ⁿ 중 값보다 크거나 같은 가장 작은 수 */
function niceMax(v: number): number {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}
const md = (date: string) => `${Number(date.slice(5, 7))}.${Number(date.slice(8, 10))}`;
const longDay = (date: string) => {
  const d = new Date(`${date}T00:00:00Z`);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${WEEKDAY[d.getUTCDay()]})`;
};

/** days: 오래된 날부터, 기간 비교를 위해 가장 긴 기간의 두 배(60일)를 받는다 */
export function TrendChart({ days }: { days: TrendDay[] }) {
  const [metric, setMetric] = useState<Metric>("visits");
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>(14);
  const [hover, setHover] = useState<number | null>(null);

  const shown = days.slice(-period);
  const before = days.slice(-period * 2, -period);
  const total = shown.reduce((s, d) => s + d[metric], 0);
  const prev = before.reduce((s, d) => s + d[metric], 0);
  const change = before.length === period && prev > 0 ? Math.round(((total - prev) / prev) * 100) : null;
  const max = niceMax(Math.max(...shown.map((d) => d[metric])));
  const label = METRICS.find((m) => m.id === metric)!.label;
  const step = period === 7 ? 1 : period === 14 ? 2 : 5;
  const active = hover != null ? shown[hover] : null;

  return (
    <div className={styles.wrap}>
      <div className={styles.controls}>
        <SegmentedControl label="지표" items={METRICS} value={metric} onChange={(v) => setMetric(v as Metric)} size="sm" isFitContent />
        <SegmentedControl
          label="기간"
          items={PERIODS.map((p) => ({ id: String(p), label: `${p}일` }))}
          value={String(period)}
          onChange={(v) => {
            setPeriod(Number(v) as (typeof PERIODS)[number]);
            setHover(null);
          }}
          size="sm"
          isFitContent
        />
      </div>

      <div className={styles.hero} aria-live="polite">
        <span className={styles.total}>{total.toLocaleString("ko-KR")}</span>
        <span className={styles.heroSub}>
          최근 {period}일 {label}
          {change != null ? (
            <span className={`${styles.delta} ${change < 0 ? styles.down : ""}`}>
              {change > 0 ? "+" : ""}
              {change}% <span className={styles.deltaSub}>앞 {period}일 대비</span>
            </span>
          ) : null}
        </span>
      </div>

      <div className={styles.plot} onMouseLeave={() => setHover(null)}>
        <div className={styles.yAxis} aria-hidden="true">
          <span>{max}</span>
          <span>{max / 2}</span>
          <span>0</span>
        </div>
        <div className={styles.area}>
          <div className={styles.grid} aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <ol className={styles.bars} aria-hidden="true" style={{ gap: period === 30 ? 2 : 6 }}>
            {shown.map((d, i) => (
              <li
                key={d.date}
                className={`${styles.col} ${hover === i ? styles.on : ""} ${hover != null && hover !== i ? styles.dim : ""}`}
                onMouseEnter={() => setHover(i)}
                onClick={() => setHover(hover === i ? null : i)}
              >
                <span className={styles.bar} style={{ height: `${(d[metric] / max) * 100}%` }} />
              </li>
            ))}
          </ol>
          {active ? (
            <div
              className={styles.tip}
              style={{ left: `${((hover! + 0.5) / shown.length) * 100}%`, top: `${(1 - active[metric] / max) * 100}%` }}
              data-edge={hover! < shown.length * 0.2 ? "start" : hover! > shown.length * 0.8 ? "end" : undefined}
            >
              <span className={styles.tipDate}>{longDay(active.date)}</span>
              <span className={styles.tipValue}>
                {label} <b>{active[metric].toLocaleString("ko-KR")}</b>
              </span>
            </div>
          ) : null}
        </div>
        <div className={styles.xAxis} aria-hidden="true">
          {shown.map((d, i) => (
            <span key={d.date}>{(shown.length - 1 - i) % step === 0 ? md(d.date) : ""}</span>
          ))}
        </div>
      </div>

      {/* 화면 읽기 프로그램용 표 */}
      <table className={styles.srOnly}>
        <caption>{`최근 ${period}일 날짜별 ${label}`}</caption>
        <tbody>
          {shown.map((d) => (
            <tr key={d.date}>
              <th scope="row">{longDay(d.date)}</th>
              <td>{d[metric]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {total === 0 ? <p className={styles.empty}>이 기간에는 아직 기록이 없어요</p> : null}
    </div>
  );
}
