import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { getScheduleFormOptions } from "@/lib/admin-data";
import { ScheduleForm } from "../schedule-form";

export const metadata: Metadata = { title: "새 일정", robots: { index: false, follow: false } };
export const instant = false;

export default async function NewSchedulePage() {
  await requireAdmin();
  const options = await getScheduleFormOptions();
  return (
    <AdminShell title="새 일정" back={{ href: "/admin/schedules", label: "일정" }}>
      <ScheduleForm options={options} />
    </AdminShell>
  );
}
