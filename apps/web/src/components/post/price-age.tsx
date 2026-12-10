"use client";

// 가격 확인한 지 30일이 지났으면 "바뀌었을 수 있어요"를 붙인다. 날마다 달라서 브라우저에서 계산한다.
import { isPriceStale } from "@duckeep/shared";
import { useSeoulToday } from "@/lib/use-seoul-today";
import styles from "./post-view.module.css";

export function PriceAge({ checkedOn }: { checkedOn: string | null }) {
  const today = useSeoulToday();
  if (!today || !isPriceStale(checkedOn, today)) return null;
  return <span className={styles.stale}>가격이 바뀌었을 수 있어요</span>;
}
