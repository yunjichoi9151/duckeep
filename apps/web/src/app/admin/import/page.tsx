import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { ImportForm } from "./import-form";
import styles from "../posts/[id]/page.module.css";

export const metadata: Metadata = { title: "스레드 글 가져오기", robots: { index: false, follow: false } };
export const instant = false;

// 허락받은 협업 계정의 발매 정보 글을 여러 개 한 번에 붙여넣어 일정으로 옮긴다.
// 글을 나누고 → 같은 상품 소식끼리 묶고 → 이미 있는 일정과 맞춰 본 뒤, 관리자가 고른 대로 적용한다.
export default async function AdminImportPage() {
  await requireAdmin();
  return (
    <AdminShell title="스레드 글 가져오기" back={{ href: "/admin/schedules", label: "일정" }}>
      <p className={styles.note}>
        허락받은 계정의 프로필에서 글 여러 개를 <b>직접 드래그해 복사</b>한 뒤 붙여넣어 주세요. 같은 상품을 다룬 소식은 하나로 묶고, 이미 있는 일정이면 새로 만들지 않고 빈 칸과 날짜만 고쳐요. 새 일정은 <b>숨김 초안</b>으로 만들어지니, 사진을 넣고 확인한 뒤 공개해 주세요.
      </p>
      <ImportForm />
    </AdminShell>
  );
}
