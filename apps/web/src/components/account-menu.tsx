"use client";

// 머리글의 사람 아이콘(프로필 사진이 있으면 사진). 로그인했으면 메뉴(내 정보 · 계정 설정 · 문의하기 · 로그아웃), 아니면 로그인 화면으로 간다.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, IconButton, Menu } from "@otbon/react";
import { avatarUrl } from "@/lib/avatar";
import { useIsStandalone } from "@/lib/standalone";
import { ChatIcon, LogoutIcon, PersonIcon, PhoneIcon, SettingsIcon } from "@/components/icons";
import { browserClient, useMember } from "@/components/member/use-member";
import { signOut } from "@/app/me/actions";
import { clearDeviceSaves } from "@/components/member/account-sync";

export function AccountMenu() {
  const router = useRouter();
  const { userId } = useMember();
  const standalone = useIsStandalone();
  // 프로필 사진이 있으면 사람 아이콘 대신 작은 사진
  const [photo, setPhoto] = useState<{ url: string; name: string } | null>(null);
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    browserClient()
      .from("profiles")
      .select("nickname, avatar_path")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => {
        const url = avatarUrl(data?.avatar_path);
        if (alive) setPhoto(url && data ? { url, name: data.nickname } : null);
      });
    return () => {
      alive = false;
    };
  }, [userId]);
  if (!userId) return <IconButton href="/me" icon={<PersonIcon />} accessibilityLabel="내 정보" variant="ghost" />;
  return (
    <Menu
      label="내 계정"
      placement="bottom end"
      trigger={
        <IconButton
          icon={photo ? <Avatar src={photo.url} name={photo.name} size="xs" isDecorative /> : <PersonIcon />}
          accessibilityLabel="내 계정 메뉴"
          variant="ghost"
        />
      }
      // 폰에서는 바텀시트로 열린다: 아이콘을 붙여 한눈에 고르게 하고, 로그아웃은 구분선 아래로 뗀다
      title={photo?.name}
      items={[
        {
          id: "main",
          items: [
            { id: "/me", label: "내 정보", icon: <PersonIcon /> },
            { id: "/me/settings", label: "계정 설정", icon: <SettingsIcon /> },
            // 홈 화면 덕킵(앱)으로 쓰는 중이면 뺀다
            ...(standalone ? [] : [{ id: "/install", label: "앱으로 추가하기", icon: <PhoneIcon /> }]),
            { id: "/contact", label: "문의하기", icon: <ChatIcon /> },
          ],
        },
        { id: "account", items: [{ id: "logout", label: "로그아웃", icon: <LogoutIcon /> }] },
      ]}
      onAction={async (id) => {
        if (id !== "logout") return router.push(String(id));
        // 이 기기의 로그인 정보를 지우고(화면 상태도 바로 바뀌게) 서버 쿠키도 지운 뒤 홈으로
        await browserClient().auth.signOut();
        clearDeviceSaves();
        await signOut();
      }}
    />
  );
}
