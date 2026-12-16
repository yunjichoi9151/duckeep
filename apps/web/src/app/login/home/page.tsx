import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { HomeLogin } from "./home-login";
import styles from "../page.module.css";

export const metadata: Metadata = { title: "홈 화면 덕킵 로그인", robots: { index: false, follow: false } };

// 아이폰 홈 화면 덕킵 로그인의 마지막 단계.
// Safari에서 열리면 번호를 보여 주고, 홈 화면 덕킵에서 열리면 번호를 입력받는다(lib/app-login.ts 아래쪽 설명)
export default function HomeLoginPage() {
  return (
    <PageShell>
      <div className={styles.wrap}>
        <HomeLogin />
      </div>
    </PageShell>
  );
}
