import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { listMapLists } from "@/lib/admin-data";
import { MapListForm, NewMapListForm } from "./list-form";
import styles from "../posts/[id]/page.module.css";

export const metadata: Metadata = { title: "저장 목록", robots: { index: false, follow: false } };
export const instant = false;

export default async function MapListsPage() {
  await requireAdmin();
  const lists = await listMapLists();

  return (
    <AdminShell title="저장 목록" back={{ href: "/admin", label: "대시보드" }}>
      <p className={styles.note}>
        지역·주제별 목록(예: 서울 팝업, 일본 덕질 여행)을 지도 앱에서 만들고 공유 링크를 넣어 두세요. 국내 목록은 네이버지도, 해외 목록은 구글맵 링크만 넣으면 돼요. 지도 페이지 위에 “내 지도 앱에 저장” 버튼으로 보여요.
      </p>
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
