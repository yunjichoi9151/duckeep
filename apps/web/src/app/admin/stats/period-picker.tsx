"use client";

// 통계 기간 고르기(7·30·90일). 주소의 ?days=로 남겨서 새로 고쳐도 그대로다
import { useRouter } from "next/navigation";
import { SegmentedControl } from "@otbon/react";

const ITEMS = [
  { id: "7", label: "7일" },
  { id: "30", label: "30일" },
  { id: "90", label: "90일" },
];

export function PeriodPicker({ days }: { days: number }) {
  const router = useRouter();
  return (
    <SegmentedControl
      label="통계 기간"
      items={ITEMS}
      value={String(days)}
      size="sm"
      isFitContent
      onChange={(v) => router.replace(v === "30" ? "/admin/stats" : `/admin/stats?days=${v}`, { scroll: false })}
    />
  );
}
