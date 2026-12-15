import type { Metadata } from "next";
import { TAG_KIND_LABEL, type TagKind } from "@duckeep/shared";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { listTags } from "@/lib/admin-data";
import { NewTagForm, TagForm } from "./tag-form";
import styles from "../posts/[id]/page.module.css";

export const metadata: Metadata = { title: "태그", robots: { index: false, follow: false } };
export const instant = false;

const ORDER: TagKind[] = ["work", "character", "brand", "other"];

export default async function TagsPage() {
  await requireAdmin();
  const tags = await listTags();
  const works = tags.filter((t) => t.kind === "work").map((t) => ({ id: t.id, name: t.name }));
  const all = tags.map((t) => ({ id: t.id, name: t.name }));

  return (
    <AdminShell title="태그" back={{ href: "/admin", label: "관리" }}>
      <p className={styles.note}>
        태그를 작품·인물·브랜드·기타로 정리해 두면 최애 페이지와 일정에서 묶어 보여 줘요. 인물은 속한 작품을 골라 주세요(예: 우사기 → 치이카와). 기타 태그는
        쓰는 게시물이 없어지면 자동으로 지워지고, 작품·인물·브랜드는 남아요.
      </p>
      {ORDER.map((kind) => {
        const list = tags.filter((t) => t.kind === kind);
        return (
          <section key={kind} className={styles.section} aria-labelledby={`tags-${kind}`}>
            <h2 id={`tags-${kind}`} className={styles.sectionTitle}>
              {TAG_KIND_LABEL[kind]} {list.length}개
            </h2>
            {list.length ? (
              list.map((t) => <TagForm key={`${t.id}-${t.kind}-${t.work_id}`} tag={t} works={works} allTags={all} />)
            ) : (
              <p className={styles.note}>아직 없어요.</p>
            )}
          </section>
        );
      })}
      <section className={styles.section} aria-labelledby="new-tag-title">
        <h2 id="new-tag-title" className={styles.sectionTitle}>
          새 태그
        </h2>
        <NewTagForm works={works} allTags={all} />
      </section>
    </AdminShell>
  );
}
