import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge } from "@otbon/react";
import Link from "next/link";
import { ChevronRightIcon } from "@/components/icons";
import { PageShell } from "@/components/page-shell";
import { PostView } from "@/components/post/post-view";
import { requireAdmin } from "@/lib/admin";
import { selectPost, toPostDetail } from "@/lib/post";
import { createOperatorClient } from "@/lib/supabase/server";
import { statusNow, STATUS_LABEL, STATUS_TONE } from "../../status";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "미리보기", robots: { index: false, follow: false } };
export const instant = false;

// 방문자 화면과 똑같이 그리되, 운영자 연결로 읽어서 초안도 보인다. 링크는 기록 없이 바로 열린다.
export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const supabase = await createOperatorClient();
  const [{ data }, { data: profile }] = await Promise.all([
    selectPost(supabase, { id }),
    supabase.from("site_profile").select("affiliate_notice").eq("id", 1).maybeSingle(),
  ]);
  if (!data) notFound();
  const post = toPostDetail(data);
  const status = statusNow(post.status, post.publishedAt);

  return (
    <>
      <div className={styles.banner} role="note">
        <span className={styles.bannerText}>
          미리보기 <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>
        </span>
        <Link href={`/admin/posts/${post.id}`} className={styles.bannerLink}>
          고치러 가기
          <ChevronRightIcon />
        </Link>
      </div>
      <PageShell>
        <PostView post={post} affiliateNotice={profile?.affiliate_notice ?? ""} isPreview />
      </PageShell>
    </>
  );
}
