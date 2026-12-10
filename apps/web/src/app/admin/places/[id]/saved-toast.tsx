"use client";

import { useEffect } from "react";
import { toast } from "@otbon/react";

export function SavedToast({ message }: { message: string }) {
  useEffect(() => {
    toast.show({ message, icon: "success" });
    window.history.replaceState(null, "", window.location.pathname);
  }, [message]);
  return null;
}
