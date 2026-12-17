import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { requireMember } from "@/lib/member";
import { DeleteAccount } from "../delete-account";
import { NicknameForm } from "../nickname-form";
import { ThreadsVerify } from "../threads-verify";
import styles from "../page.module.css";

export const metadata: Metadata = { title: "계정 설정", robots: { index: false, follow: false } };
export const instant = false;

// 계정 설정: 활동명 · 스레드 아이디 인증 · (맨 아래) 탈퇴.
// 내 정보 카드의 톱니, 머리글 사람 메뉴의 "계정 설정"으로 들어온다. 로그아웃은 머리글 사람 메뉴에, 알림 설정은 알림함 톱니에 있다.
export default async function SettingsPage() {
  const viewer = await requireMember("/me/settings");
  return (
    <PageShell>
      <div className={styles.formPage}>
        <h1 className={styles.title}>계정 설정</h1>

        <section className={styles.section} aria-labelledby="set-name">
          <h2 id="set-name" className={styles.sectionTitle}>
            활동명
          </h2>
          <p className={styles.help}>사이트에는 이 이름만 보여요.</p>
          <NicknameForm nickname={viewer.profile.nickname} />
        </section>

        <section id="threads" className={styles.section} aria-labelledby="set-threads">
          <h2 id="set-threads" className={styles.sectionTitle}>
            스레드 아이디 인증
          </h2>
          <ThreadsVerify verified={viewer.profile.threadsHandle} />
        </section>

        {viewer.isAdmin ? null : (
          <div className={styles.leave}>
            <span>덕킵을 더 쓰지 않으려면</span>
            <DeleteAccount />
          </div>
        )}
      </div>
    </PageShell>
  );
}
