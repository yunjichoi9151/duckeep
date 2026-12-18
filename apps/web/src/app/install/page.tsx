import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { InstallBenefits, InstallGuide } from "@/components/install/install-guide";
import styles from "@/components/install/install.module.css";

export const metadata: Metadata = { title: "앱으로 추가하기", description: "휴대폰 홈 화면에 덕킵을 추가해 앱처럼 쓰는 방법" };

// 언제든 찾아올 수 있는 "앱으로 추가하기" 안내(바닥글·계정 메뉴에서 온다). 지금 기기·브라우저에 맞는 방법만 보여 준다
export default function InstallPage() {
  return (
    <PageShell>
      <div className={styles.page}>
        <div className={styles.head}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon-192.png" alt="" />
          <div>
            <h1 className={styles.title}>덕킵을 앱처럼 쓰기</h1>
            <p className={styles.sub}>홈 화면에 추가하면 아이콘을 눌러 바로 열려요</p>
          </div>
        </div>
        <InstallBenefits />
        <InstallGuide />
      </div>
    </PageShell>
  );
}
