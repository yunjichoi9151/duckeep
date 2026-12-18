import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { getScheduleForEdit, getScheduleFormOptions } from "@/lib/admin-data";
import { SavedToast } from "../../places/[id]/saved-toast";
import { DeleteScheduleButton } from "../delete-schedule";
import { ScheduleForm } from "../schedule-form";
import styles from "../../posts/[id]/page.module.css";

export const metadata: Metadata = { title: "일정 수정하기", robots: { index: false, follow: false } };
export const instant = false;

export default async function EditSchedulePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [schedule, options, { saved }] = await Promise.all([getScheduleForEdit(id), getScheduleFormOptions(), searchParams]);
  if (!schedule) notFound();

  return (
    <AdminShell title="일정 수정하기" back={{ href: "/admin/schedules", label: "일정" }}>
      {saved ? <SavedToast message="일정을 올렸어요" /> : null}
      <ScheduleForm schedule={schedule} options={options} />
      <div className={styles.danger}>
        <DeleteScheduleButton id={schedule.id} title={schedule.title} />
      </div>
    </AdminShell>
  );
}
