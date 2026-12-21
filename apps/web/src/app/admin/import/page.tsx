import type { Metadata } from "next";
import Link from "next/link";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { getScheduleFormOptions } from "@/lib/admin-data";
import { createOperatorClient } from "@/lib/supabase/server";
import { ImportForm } from "./import-form";
import styles from "../posts/[id]/page.module.css";

export const metadata: Metadata = { title: "스레드 글 가져오기", robots: { index: false, follow: false } };
export const instant = false;

// 허락받은 협업 계정(지금은 figuredaisuki)의 발매 정보 글을 하나씩 붙여넣어 일정으로 옮긴다.
// 붙여넣으면 칸이 채워지고, 이미 있는 일정이면 그 일정에 반영할지 고른다. 사진을 넣고 바로 저장한 뒤 다음 글을 붙여넣는다.
export default async function AdminImportPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const [options, { saved }] = await Promise.all([getScheduleFormOptions(), searchParams]);
  const savedId = Number(saved);
  const { data: savedRow } = Number.isInteger(savedId) && savedId > 0 ? await (await createOperatorClient()).from("schedules").select("id, title").eq("id", savedId).maybeSingle() : { data: null };
  return (
    <AdminShell title="스레드 글 가져오기" back={{ href: "/admin/schedules", label: "일정" }}>
      <p className={styles.note}>
        스레드에서 글 하나를 통째로 복사해 붙여넣어 주세요. 칸이 채워지면 사진을 넣고 저장해요. 제보자는 <b>@figuredaisuki</b>로 들어가요(바꿀 수 있어요).
      </p>
      {savedRow ? (
        <p className={styles.note} role="status">
          저장했어요: <Link href={`/admin/schedules/${savedRow.id}`}>{savedRow.title}</Link>. 다음 글을 붙여넣어 주세요.
        </p>
      ) : null}
      <ImportForm options={options} />
    </AdminShell>
  );
}
