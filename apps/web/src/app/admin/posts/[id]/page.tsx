import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { postPath } from "@duckeep/shared";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { isCoupangApiReady } from "@/lib/coupang";
import { getPostForEdit, listPlaces, listSeries, listTagNames, nextNumbers } from "@/lib/admin-data";
import { PostForm } from "../post-form";
import { DeletePostButton } from "./delete-post";
import { ItemsEditor } from "./items-editor";
import { statusNow } from "../status";
import { StatusBar } from "./status-bar";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "게시물 고치기", robots: { index: false, follow: false } };
export const instant = false;

export default async function EditPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ place?: string }>;
}) {
  await requireAdmin();
  const [{ id: rawId }, sp] = await Promise.all([params, searchParams]);
  // 이 게시물에서 새 장소를 등록하고 돌아왔으면, 그 장소로 장소 아이템 추가 칸을 열어 둔다
  const newPlaceId = Number(sp.place) || undefined;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const [post, series, numbers, tags, places] = await Promise.all([
    getPostForEdit(id),
    listSeries(),
    nextNumbers(),
    listTagNames(id),
    listPlaces(),
  ]);
  if (!post) notFound();
  const seriesSlug = series.find((s) => s.id === post.series_id)?.slug;
  const publicPath = seriesSlug ? postPath(seriesSlug, post) : null;

  return (
    <AdminShell title="게시물 고치기" back={{ href: "/admin/posts", label: "게시물" }}>
      <StatusBar
        id={post.id}
        status={statusNow(post.status, post.published_at)}
        publishedAt={post.published_at}
        publicPath={publicPath}
        itemCount={post.items.length}
      />

      <ItemsEditor
        key={newPlaceId ?? "items"}
        postId={post.id}
        items={post.items}
        places={places.map((p) => ({ id: p.id, name: p.name }))}
        newPlaceId={newPlaceId}
        coupangReady={isCoupangApiReady()}
      />

      <section className={styles.section} aria-labelledby="post-info-title">
        <h2 id="post-info-title" className={styles.sectionTitle}>
          게시물 정보
        </h2>
        <PostForm series={series} nextNumbers={numbers} allTags={tags} post={post} />
      </section>

      <div className={styles.danger}>
        <DeletePostButton id={post.id} title={post.title} />
      </div>
    </AdminShell>
  );
}
