import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { listSeries, listTagNames, nextNumbers } from "@/lib/admin-data";
import { PostForm } from "../post-form";

export const metadata: Metadata = { title: "새 게시물", robots: { index: false, follow: false } };
export const instant = false;

export default async function NewPostPage() {
  await requireAdmin();
  const [series, numbers, tags] = await Promise.all([listSeries(), nextNumbers(), listTagNames()]);

  return (
    <AdminShell title="새 게시물" back={{ href: "/admin/posts", label: "게시물" }}>
      <PostForm series={series} nextNumbers={numbers} allTags={tags} />
    </AdminShell>
  );
}
