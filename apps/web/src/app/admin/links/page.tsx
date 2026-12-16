import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { LinkChecker } from "./link-checker";
import styles from "../inquiries/page.module.css";

export const metadata: Metadata = { title: "링크 점검", robots: { index: false, follow: false } };
export const instant = false;

export default async function LinksPage() {
  await requireAdmin();
  return (
    <AdminShell title="링크 점검" back={{ href: "/admin", label: "대시보드" }}>
      <p className={styles.note}>
        공개한 게시물의 상품·링크가 아직 열리는지 확인해요(최대 100개). 쇼핑몰은 자동 확인을 막는 곳이 많아서, “직접 확인”으로 나오면 눌러서
        열어 보세요. 판매가 끝났으면 아이템을 고쳐 “판매 종료”로 바꿔 주세요.
      </p>
      <LinkChecker />
    </AdminShell>
  );
}
