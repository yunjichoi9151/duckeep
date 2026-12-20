import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { getSchedules } from "@/lib/content";
import { ClearSaved, SavedList } from "./saved-list";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "저장", robots: { index: false, follow: true } };

// 저장 목록은 방문자 기기에 있어서 화면은 브라우저에서 채운다
export default async function SavedPage() {
  // 저장한 일정을 포스터로 보여 주려고 공개 일정(사진·장소)을 같이 넘긴다(어떤 걸 저장했는지는 브라우저가 안다)
  const cards = await getSchedules();
  return (
    <PageShell width="wide">
      <div className={styles.headRow}>
        <h1 className={styles.title}>저장</h1>
      </div>
      <SavedList cards={cards} />
      {/* 모두 지우기는 드물게 쓰고 되돌릴 수 없어, 제목 옆이 아니라 목록 맨 아래에 둔다 */}
      <div className={styles.clearRow}>
        <ClearSaved />
      </div>
    </PageShell>
  );
}
