"use client";

// 머리글의 "올리기". 일정 / 굿즈 자랑 중에서 고른다(좁은 화면에서는 아래에서 올라오는 시트).
// 로그인 전이면 각 작성 화면이 로그인으로 보낸다.
import { useRouter } from "next/navigation";
import { Button, Menu } from "@otbon/react";
import { CalendarIcon, PhotoIcon, PlusIcon, StarIcon } from "@/components/icons";
import styles from "./upload-menu.module.css";

export function UploadMenu() {
  const router = useRouter();
  return (
    <Menu
      label="올리기"
      title="무엇을 올릴까요?"
      placement="bottom end"
      trigger={
        <Button size="md" iconStart={<PlusIcon />} accessibilityLabel="올리기" className={styles.button}>
          {/* 좁은 폰(420px 아래)에서는 글자를 숨기고 + 만 보인다(머리글 아이콘이 많아 넘치지 않게) */}
          <span className={styles.label}>올리기</span>
        </Button>
      }
      items={[
        // 오른쪽 설명은 두지 않는다(이름만으로 충분하고 메뉴가 넓어진다). 일정에 발매·예약 판매가 들어가는 건 작성 화면에서 고른다
        { id: "/schedule/new", label: "일정", icon: <CalendarIcon /> },
        { id: "/goods/new", label: "굿즈 자랑", icon: <PhotoIcon /> },
        { id: "/recommend/new", label: "추천템", icon: <StarIcon /> },
      ]}
      onAction={(id) => router.push(id)}
    />
  );
}
