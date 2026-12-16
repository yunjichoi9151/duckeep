"use client";

// 좁은 화면: 제목줄 왼쪽 메뉴 버튼 → 왼쪽에서 나오는 서랍에 같은 메뉴
import { useState } from "react";
import { Drawer, IconButton } from "@otbon/react";
import { AdminNav, type AdminNavCounts } from "./admin-nav";
import { AdminNavFooter } from "./admin-nav-footer";

const MenuIcon = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);

export function AdminMenuButton({ counts }: { counts: AdminNavCounts }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton icon={<MenuIcon />} accessibilityLabel="관리 메뉴 열기" variant="ghost" onPress={() => setOpen(true)} />
      <Drawer isOpen={open} onOpenChange={setOpen} title="Duckeep 관리" placement="start" footer={<AdminNavFooter />}>
        <div onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
          <AdminNav counts={counts} />
        </div>
      </Drawer>
    </>
  );
}
