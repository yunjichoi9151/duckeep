import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { listMapLists } from "@/lib/admin-data";
import { MapListForm, NewMapListForm } from "./list-form";
import styles from "../posts/[id]/page.module.css";

export const metadata: Metadata = { title: "지도 목록", robots: { index: false, follow: false } };
export const instant = false;

export default async function MapListsPage() {
  await requireAdmin();
  const lists = await listMapLists();

  return (
    <AdminShell title="지도 목록" back={{ href: "/admin", label: "대시보드" }}>
      <p className={styles.note}>지도 앱에서 만든 목록의 공유 링크를 넣어 두면 지도 페이지의 “내 지도 앱에 저장” 버튼으로 보여요. 국내는 네이버지도, 해외는 구글맵.</p>
      {lists.map((l) => (
        <MapListForm key={l.id} list={l} />
      ))}
      <section className={styles.section} aria-labelledby="new-list-title">
        <h2 id="new-list-title" className={styles.sectionTitle}>
          새 목록
        </h2>
        <NewMapListForm />
      </section>
    </AdminShell>
  );
}
