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
  return (
    <p className={styles.error} role="alert">
      {state.message}
    </p>
  );
}
