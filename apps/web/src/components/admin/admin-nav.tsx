"use client";

// 관리 화면 왼쪽 메뉴(넓은 화면) · 서랍 메뉴(좁은 화면). 옷본 SideNav.
// 묶음: 콘텐츠(올리는 것) · 회원(사람이 보낸 것) · 운영(살피는 것)
import { usePathname } from "next/navigation";
import { SideNav, type SideNavSection } from "@otbon/react";

const SECTIONS: SideNavSection[] = [
  { id: "top", items: [{ id: "home", label: "대시보드", href: "/admin" }] },
  {
    id: "content",
    title: "콘텐츠",
    items: [
      { id: "posts", label: "게시물", href: "/admin/posts" },
      { id: "schedules", label: "일정", href: "/admin/schedules" },
      { id: "places", label: "장소", href: "/admin/places" },
      { id: "lists", label: "저장 목록", href: "/admin/lists" },
      { id: "tags", label: "태그", href: "/admin/tags" },
    ],
  },
  {
    id: "members",
    title: "회원",
    items: [
      { id: "reports", label: "신고", href: "/admin/reports" },
      { id: "threads", label: "스레드 인증", href: "/admin/threads" },
      { id: "inquiries", label: "문의", href: "/admin/inquiries" },
    ],
  },
  {
    id: "ops",
    title: "운영",
    items: [
      { id: "stats", label: "통계", href: "/admin/stats" },
      { id: "links", label: "링크 점검", href: "/admin/links" },
      { id: "settings", label: "프로필·시리즈", href: "/admin/settings" },
    ],
  },
];

const IDS = SECTIONS.flatMap((s) => s.items.map((i) => i.id)).filter((id) => id !== "home");

export function AdminNav() {
  const pathname = usePathname();
  const seg = pathname.split("/")[2];
  const currentId = seg && IDS.includes(seg) ? seg : pathname === "/admin" ? "home" : undefined;
  return <SideNav label="관리 메뉴" sections={SECTIONS} currentId={currentId} />;
}
