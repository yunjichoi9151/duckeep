import type { Metadata } from "next";
import { EmptyState } from "@otbon/react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { listInquiries } from "@/lib/admin-data";
import { mediaUrl } from "@/lib/supabase/public";
import { InquiryCard } from "./inquiry-card";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "문의", robots: { index: false, follow: false } };
export const instant = false;

const dateFormat = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });

export default async function InquiriesPage() {
  await requireAdmin();
  const inquiries = await listInquiries();

  return (
    <AdminShell title="문의" back={{ href: "/admin", label: "대시보드" }}>
      <p className={styles.note}>바닥글의 “문의하기”로 받은 문의예요. 1년이 지나면 지워져요.</p>
      {inquiries.length ? (
        <ul className={styles.list}>
          {inquiries.map((q) => (
            <InquiryCard key={q.id} inquiry={q} receivedAt={dateFormat.format(new Date(q.created_at))} imageUrls={(q.image_paths ?? []).flatMap((p) => mediaUrl(p) ?? [])} />
          ))}
        </ul>
      ) : (
        <EmptyState title="아직 받은 문의가 없어요" />
      )}
    </AdminShell>
  );
}
