"use client";

// 할 일의 "일반 쿠팡 주소"를 내 파트너스 링크로 한꺼번에 바꾸는 버튼(API 키가 있을 때만 보인다)
import { useTransition } from "react";
import { Button, toast } from "@otbon/react";
import { convertPlainCoupangLinks } from "./actions";

export function ConvertCoupangButton() {
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant="outline"
      isPending={pending}
      onPress={() =>
        start(async () => {
          const r = await convertPlainCoupangLinks();
          if (!r.ok) toast.show({ message: r.message, icon: "error" });
          else if (r.data.left) toast.show({ message: `${r.data.converted}개 바꿨어요. 남은 ${r.data.left}개는 한 번 더 눌러 주세요`, icon: "success" });
          else toast.show({ message: `${r.data.converted}개 모두 파트너스 링크로 바꿨어요`, icon: "success" });
        })
      }
    >
      파트너스 링크로 바꾸기
    </Button>
  );
}
