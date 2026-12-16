"use client";

// 옷본 TopBar의 뒤로 가기(start="back")를 그대로 쓴다. 기본 동작(브라우저 뒤로) 대신
// 위 단계 화면으로 보낸다: 새로 고친 뒤나 주소로 바로 들어와도 갈 곳이 늘 같다.
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { TopBar } from "@otbon/react";

type Props = { title: string; back?: { href: string; label: string }; end?: ReactNode; menu?: ReactNode };

export function AdminTopBar({ title, back, end, menu }: Props) {
  const router = useRouter();
  return (
    <TopBar
      variant="default"
      title={title}
      start={back ? "back" : menu}
      onBack={back ? () => router.push(back.href) : undefined}
      backLabel={back ? `${back.label}로 돌아가기` : undefined}
      end={end}
    />
  );
}
