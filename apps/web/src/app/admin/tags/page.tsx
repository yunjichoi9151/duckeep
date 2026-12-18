import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { listTags } from "@/lib/admin-data";
import { TagList } from "./tag-list";

export const metadata: Metadata = { title: "태그", robots: { index: false, follow: false } };
export const instant = false;

export default async function TagsPage() {
  await requireAdmin();
  const tags = await listTags();
  const works = tags.filter((t) => t.kind === "work").map((t) => ({ id: t.id, name: t.name }));
  const all = tags.map((t) => ({ id: t.id, name: t.name }));

  return (
    <AdminShell title="태그" back={{ href: "/admin", label: "대시보드" }}>
      <TagList tags={tags} works={works} allTags={all} />
    </AdminShell>
  );
}
