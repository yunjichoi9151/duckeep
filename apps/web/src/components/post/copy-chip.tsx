"use client";

// 정보 아이템의 복사용 문구(일본어 검색어 등). 누르면 복사하고 알려 준다.
import { Button, toast } from "@otbon/react";
import { CopyIcon } from "@/components/icons";

export function CopyChip({ text }: { text: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.show({ message: "복사했어요", icon: "success" });
    } catch {
      toast.show({ message: "복사하지 못했어요. 길게 눌러 직접 복사해 주세요", icon: "error" });
    }
  }

  return (
    <Button variant="secondary" size="sm" iconEnd={<CopyIcon />} onPress={copy} accessibilityLabel={`${text} 복사`}>
      {text}
    </Button>
  );
}
