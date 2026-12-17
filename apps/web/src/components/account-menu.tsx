"use client";

// 머리글의 사람 아이콘. 로그인했으면 메뉴(내 정보 · 계정 설정 · 문의하기 · 로그아웃), 아니면 로그인 화면으로 간다.
import { useRouter } from "next/navigation";
import { IconButton, Menu } from "@otbon/react";
import { PersonIcon } from "@/components/icons";
import { browserClient, useMember } from "@/components/member/use-member";
import { signOut } from "@/app/me/actions";

export function AccountMenu() {
  const router = useRouter();
  const { userId } = useMember();
  if (!userId) return <IconButton href="/me" icon={<PersonIcon />} accessibilityLabel="내 정보" variant="ghost" />;
  return (
    <Menu
      label="내 계정"
      placement="bottom end"
      trigger={<IconButton icon={<PersonIcon />} accessibilityLabel="내 계정 메뉴" variant="ghost" />}
      items={[
        { id: "/me", label: "내 정보" },
        { id: "/me/settings", label: "계정 설정" },
        { id: "/contact", label: "문의하기" },
        { id: "logout", label: "로그아웃" },
      ]}
      onAction={async (id) => {
        if (id !== "logout") return router.push(String(id));
        // 이 기기의 로그인 정보를 지우고(화면 상태도 바로 바뀌게) 서버 쿠키도 지운 뒤 홈으로
        await browserClient().auth.signOut();
        await signOut();
      }}
    />
  );
}
