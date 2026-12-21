"use client";

import { useEffect, useRef } from "react";
import { toast } from "@otbon/react";

export function SavedToast({ message }: { message: string }) {
  // 한 번만(다녀온 화면을 숨겼다 다시 보여 줄 때 effect가 다시 돌아도 또 뜨지 않게)
  const shown = useRef(false);
  useEffect(() => {
    if (shown.current) return;
    shown.current = true;
    toast.show({ message, icon: "success" });
    window.history.replaceState(null, "", window.location.pathname);
  }, [message]);
  return null;
}
