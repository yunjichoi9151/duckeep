import type { Metadata } from "next";
import { Button, EmptyState } from "@otbon/react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PlusIcon } from "@/components/icons";
import { requireAdmin } from "@/lib/admin";
import { listPosts } from "@/lib/admin-data";
import { PostsTable } from "./posts-table";

export const metadata: Metadata = { title: "게시물", robots: { index: false, follow: false } };
export const instant = false;

export default async function AdminPostsPage() {
  await requireAdmin();
  const posts = await listPosts();

  return (
    <AdminShell
      title="게시물"
      width="wide"
      back={{ href: "/admin", label: "대시보드" }}
      end={
        <Button href="/admin/posts/new" size="sm" iconStart={<PlusIcon />}>
          새 게시물
        </Button>
      }
    >
      {posts.length ? (
        <PostsTable posts={posts} />
      ) : (
        <EmptyState
          title="아직 게시물이 없어요"
          description="카드뉴스를 만들면서 초안을 함께 만들어 두세요."
          action={<Button href="/admin/posts/new">첫 게시물 만들기</Button>}
        />
      )}
    </AdminShell>
  );
}
