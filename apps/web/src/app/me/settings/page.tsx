import type { Metadata } from "next";
import { Button, TextButton } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { ChevronLeftIcon } from "@/components/icons";
import { requireMember } from "@/lib/member";
import { signOut } from "../actions";
import { DeleteAccount } from "../delete-account";
import { NicknameForm } from "../nickname-form";
import { ThreadsVerify } from "../threads-verify";
import styles from "../page.module.css";

export const metadata: Metadata = { title: "계정 설정", robots: { index: false, follow: false } };
export const instant = false;

// 계정 설정: 활동명 · 스레드 아이디 인증 · 로그아웃 · 탈퇴. 내 정보 카드의 "계정 설정"으로 들어온다.
export default async function SettingsPage() {
  const viewer = await requireMember("/me/settings");
  return (
    <PageShell>
      <div className={styles.formPage}>
        <div>
          <TextButton href="/me" size="sm" variant="neutral" iconStart={<ChevronLeftIcon />}>
            내 정보
          </TextButton>
          <h1 className={styles.title}>계정 설정</h1>
        </div>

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

        <section className={styles.section} aria-labelledby="set-account">
          <h2 id="set-account" className={styles.sectionTitle}>
            로그인
          </h2>
          <div className={styles.row}>
            <form action={signOut}>
              <Button type="submit" variant="secondary" size="sm">
                로그아웃
              </Button>
            </form>
          </div>
          {viewer.isAdmin ? null : <DeleteAccount />}
        </section>
      </div>
    </PageShell>
  );
}
