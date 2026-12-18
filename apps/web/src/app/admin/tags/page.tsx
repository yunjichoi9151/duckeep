import type { Metadata } from "next";
import { TAG_KIND_LABEL, type TagKind } from "@duckeep/shared";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { listTags } from "@/lib/admin-data";
import { NewTagForm, TagForm } from "./tag-form";
import styles from "../posts/[id]/page.module.css";

export const metadata: Metadata = { title: "태그", robots: { index: false, follow: false } };
export const instant = false;

const ORDER: TagKind[] = ["other", "work", "character", "brand"];

export default async function TagsPage() {
  await requireAdmin();
  const tags = await listTags();
  const works = tags.filter((t) => t.kind === "work").map((t) => ({ id: t.id, name: t.name }));
  const all = tags.map((t) => ({ id: t.id, name: t.name }));

  return (
    <AdminShell title="태그" back={{ href: "/admin", label: "대시보드" }}>
      <p className={styles.note}>태그는 작품·캐릭터·브랜드·판매처만 써요. 캐릭터는 속한 작품을 골라 주세요.</p>
      {ORDER.map((kind) => {
        const list = tags.filter((t) => t.kind === kind);
        // 정리할 태그가 없으면 '정리 필요' 묶음은 숨긴다
        if (kind === "other" && !list.length) return null;
        return (
          <section key={kind} className={styles.section} aria-labelledby={`tags-${kind}`}>
            <h2 id={`tags-${kind}`} className={styles.sectionTitle}>
              {kind === "other" ? "정리 필요" : TAG_KIND_LABEL[kind]} {list.length}개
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
