import type { Metadata } from "next";
import { EmptyState } from "@otbon/react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { listMembers } from "@/lib/admin-data";
import { MembersTable } from "./members-table";

export const metadata: Metadata = { title: "회원 목록", robots: { index: false, follow: false } };
export const instant = false;

// 회원 목록: 누가 언제 가입·로그인했고 무엇을 올렸는지 보고, 필요하면 정지·해제한다(신고 화면에서도 정지할 수 있다)
export default async function MembersPage() {
  await requireAdmin();
  const members = await listMembers();
  return (
    <AdminShell title="회원 목록" width="wide" back={{ href: "/admin", label: "대시보드" }}>
      {members.length ? <MembersTable members={members} /> : <EmptyState title="아직 가입한 회원이 없어요" />}
    </AdminShell>
  );
}
