import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { listMapLists } from "@/lib/admin-data";
import { PlaceForm } from "../place-form";

export const metadata: Metadata = { title: "새 장소", robots: { index: false, follow: false } };
export const instant = false;

export default async function NewPlacePage({ searchParams }: { searchParams: Promise<{ post?: string }> }) {
  await requireAdmin();
  const [lists, sp] = await Promise.all([listMapLists(), searchParams]);
  const post = Number(sp.post);
  const returnPost = Number.isInteger(post) && post > 0 ? post : undefined;
  return (
    <AdminShell
      title="새 장소"
      back={returnPost ? { href: `/admin/posts/${returnPost}`, label: "게시물" } : { href: "/admin/places", label: "장소" }}
    >
      <PlaceForm lists={lists} returnPost={returnPost} />
    </AdminShell>
  );
}
