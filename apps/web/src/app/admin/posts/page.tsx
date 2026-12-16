import type { Metadata } from "next";
import { Avatar, Badge, Button, EmptyState, List, ListItem } from "@otbon/react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PlusIcon } from "@/components/icons";
import { requireAdmin } from "@/lib/admin";
import { listPosts } from "@/lib/admin-data";
import { formatSeoulDateTime, STATUS_LABEL, STATUS_TONE } from "./status";

export const metadata: Metadata = { title: "게시물", robots: { index: false, follow: false } };
export const instant = false;

export default async function AdminPostsPage() {
  await requireAdmin();
  const posts = await listPosts();

  return (
    <AdminShell
      title="게시물"
      back={{ href: "/admin", label: "대시보드" }}
      end={
        <Button href="/admin/posts/new" iconStart={<PlusIcon />}>
          새 게시물
        </Button>
      }
    >
      {posts.length ? (
        <List aria-label="게시물 목록">
          {posts.map((p) => (
            <ListItem
              key={p.id}
              href={`/admin/posts/${p.id}`}
              start={<Avatar src={p.coverUrl ?? undefined} name={p.title} shape="square" size="md" isDecorative />}
              title={p.title}
              description={
                p.status === "scheduled" && p.publishedAt
                  ? `${p.label} · ${formatSeoulDateTime(p.publishedAt)} 공개 예약`
                  : `${p.label} · 아이템 ${p.itemCount}개`
              }
              end={<Badge tone={STATUS_TONE[p.status]}>{STATUS_LABEL[p.status]}</Badge>}
            />
          ))}
        </List>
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
