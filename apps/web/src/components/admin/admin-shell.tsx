// 관리자 화면 공통 틀: 위쪽 제목줄(옷본 TopBar: 뒤로 가기·제목·오른쪽 버튼) + 본문
import type { ReactNode } from "react";
import { AdminTopBar } from "./admin-top-bar";
import styles from "./admin-shell.module.css";

type Props = {
  title: string;
  back?: { href: string; label: string };
  end?: ReactNode;
  children: ReactNode;
};

export function AdminShell({ title, back, end, children }: Props) {
  return (
    <div className={styles.shell}>
      <AdminTopBar title={title} back={back} end={end} />
      <main className={styles.main}>{children}</main>
    </div>
  );
}
