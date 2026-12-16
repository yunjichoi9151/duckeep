"use client";

// 머리글의 "올리기". 일정 / 굿즈 자랑 중에서 고른다(좁은 화면에서는 아래에서 올라오는 시트).
// 로그인 전이면 각 작성 화면이 로그인으로 보낸다.
import { useRouter } from "next/navigation";
import { Button, Menu } from "@otbon/react";
import { CalendarIcon, PlusIcon } from "@/components/icons";

export function UploadMenu() {
  const router = useRouter();
  return (
    <Menu
      label="올리기"
      title="무엇을 올릴까요?"
      placement="bottom end"
      trigger={
        <Button size="sm" iconStart={<PlusIcon />}>
          올리기
        </Button>
      }
      items={[
        { id: "/schedule/new", label: "일정", icon: <CalendarIcon />, end: "행사·발매·예약 판매" },
        { id: "/brag/new", label: "굿즈 자랑", icon: <PlusIcon />, end: "내 굿즈 사진" },
      ]}
      onAction={(id) => router.push(id)}
    />
  );
}
