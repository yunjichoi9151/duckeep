import type { Metadata } from "next";
import { TAG_KIND_LABEL, type TagKind } from "@duckeep/shared";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { getTodo, listTags } from "@/lib/admin-data";
import { WorkRequests } from "./work-requests";
import { NewTagForm, TagForm } from "./tag-form";
import styles from "../posts/[id]/page.module.css";

export const metadata: Metadata = { title: "태그", robots: { index: false, follow: false } };
export const instant = false;

const ORDER: TagKind[] = ["other", "work", "character", "brand"];

export default async function TagsPage() {
  await requireAdmin();
  const [tags, todo] = await Promise.all([listTags(), getTodo()]);
  const works = tags.filter((t) => t.kind === "work").map((t) => ({ id: t.id, name: t.name }));
  const all = tags.map((t) => ({ id: t.id, name: t.name }));

  return (
    <AdminShell title="태그" back={{ href: "/admin", label: "대시보드" }}>
      <p className={styles.note}>
        태그는 작품·캐릭터·브랜드·판매처만 써요. 캐릭터는 속한 작품을 골라 주세요(예: 우사기 → 치이카와). 작품과 캐릭터 이름이 같으면 작품 하나로 둬요.
        장소는 장소 아이템으로, 굿즈 이름·종류는 제목과 아이템에 적어요. 게시물에서 새로 친 태그는 &lsquo;정리 필요&rsquo;로 들어오니 종류를 고르거나
        지워 주세요.
      </p>
      {todo.workRequests.length ? (
        <section id="work-requests" className={styles.section} aria-labelledby="work-requests-title">
          <h2 id="work-requests-title" className={styles.sectionTitle}>
            작품 추가 요청 {todo.workRequests.length}개
          </h2>
          <p className={styles.note}>
            관심 작품 고르기에서 회원이 찾지 못한 작품이에요. 이미 있는 작품의 다른 이름이면 닫고, 그 작품의 같은 말에 넣어 주세요.
          </p>
          <WorkRequests requests={todo.workRequests} />
        </section>
      ) : null}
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
