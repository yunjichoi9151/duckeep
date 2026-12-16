"use client";

// 게시물 주소 공유. 폰에서는 기기 공유 창(카카오톡·스레드 등)을, 안 되면 주소를 복사한다.
import { Button, IconButton, toast } from "@otbon/react";
import { ShareIcon } from "@/components/icons";

export function ShareButton({ title, path, iconOnly = false }: { title: string; path: string; iconOnly?: boolean }) {
  async function share() {
    const url = new URL(path, window.location.origin).toString();
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.show({ message: "주소를 복사했어요", icon: "success" });
    } catch {
      toast.show({ message: "주소를 복사하지 못했어요", icon: "error" });
    }
  }

  if (iconOnly) {
    return <IconButton icon={<ShareIcon />} accessibilityLabel="공유" variant="ghost" onPress={share} />;
  }
  return (
    <Button variant="neutral" size="sm" iconStart={<ShareIcon />} onPress={share}>
      공유
    </Button>
  );
}
