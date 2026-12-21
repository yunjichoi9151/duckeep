"use client";

// 저장 결과를 알려 준다. 성공은 잠깐 뜨는 알림(Toast)으로, 실패는 폼 아래 글자로 남긴다.
import { useEffect, useRef } from "react";
import { toast } from "@otbon/react";
import type { ActionState } from "@/lib/admin-form-types";
import styles from "@/components/form/form.module.css";

export function FormStatus({ state }: { state: ActionState }) {
  // 같은 결과로는 한 번만 알린다(숨겨 둔 화면을 다시 보여 줄 때 effect가 다시 돌아도 또 뜨지 않게)
  const shown = useRef<ActionState>(null);
  useEffect(() => {
    if (!state?.ok || !state.message || shown.current === state) return;
    shown.current = state;
    toast.show({ message: state.message, icon: "success" });
  }, [state]);
  if (!state || state.ok || !state.message) return null;
  // 칸별 오류가 있으면 무엇이 문제인지 같이 적는다(두 개까지, 나머지는 "외 n개")
  const problems = [...new Set(Object.values(state.errors ?? {}))];
  const detail = problems.length ? ` · ${problems.slice(0, 2).join(" · ")}${problems.length > 2 ? ` 외 ${problems.length - 2}개` : ""}` : "";
  return (
    <p className={styles.error} role="alert">
      {state.message}
      {detail}
    </p>
  );
}
