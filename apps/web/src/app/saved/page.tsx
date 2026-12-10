import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { SavedList } from "./saved-list";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "찜한 게시물", robots: { index: false, follow: true } };

// 찜 목록은 방문자 기기에만 있어서 화면은 브라우저에서 채운다
export default function SavedPage() {
  return (
    <PageShell>
      <h1 className={styles.title}>찜한 게시물</h1>
      <SavedList />
    </PageShell>
  );
}
