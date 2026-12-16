import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { SavedList } from "./saved-list";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "저장", robots: { index: false, follow: true } };

// 저장 목록은 방문자 기기에 있어서 화면은 브라우저에서 채운다
export default function SavedPage() {
  return (
    <PageShell>
      <h1 className={styles.title}>저장</h1>
      <SavedList />
    </PageShell>
  );
}
