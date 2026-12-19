import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { getSiteProfile } from "@/lib/content";
import { requireMember } from "@/lib/member";
import { createClient } from "@/lib/supabase/server";
import { normalizeThreadsHandle } from "@/lib/threads";
import { AvatarField } from "../avatar-field";
import { DeleteAccount } from "../delete-account";
import { NicknameForm } from "../nickname-form";
import { ThreadsVerify } from "../threads-verify";
import styles from "../page.module.css";

export const metadata: Metadata = { title: "계정 설정", robots: { index: false, follow: false } };
export const instant = false;

// 계정 설정: 프로필 사진 · 활동명 · 스레드 아이디 인증 · (맨 아래) 탈퇴.
// 내 정보 카드의 톱니, 머리글 사람 메뉴의 "계정 설정"으로 들어온다. 로그아웃은 머리글 사람 메뉴에, 알림 설정은 알림함 톱니에 있다.
export default async function SettingsPage() {
  const [viewer, site] = await Promise.all([requireMember("/me/settings"), getSiteProfile()]);
  const supabase = await createClient();
  const { data: claim } = await supabase.from("threads_claims").select("handle, code, requested_at, rejected_at").eq("user_id", viewer.id).maybeSingle();
  // DM 받을 덕킵 스레드 계정: 운영자 설정 > 사이트 링크에 넣어 둔 스레드 주소에서 읽는다
  const officialLink = site.links.find((l) => /threads\.(com|net)\/@/i.test(l.url));
  const official = officialLink ? normalizeThreadsHandle(officialLink.url) : null;
  return (
    <PageShell>
      <div className={styles.formPage}>
        <h1 className={styles.title}>계정 설정</h1>

        <section className={styles.section} aria-labelledby="set-photo">
          <h2 id="set-photo" className={styles.sectionTitle}>
            프로필 사진
          </h2>
          <AvatarField nickname={viewer.profile.nickname} src={viewer.profile.avatarUrl} />
        </section>

        {/* 스레드를 인증하면 "아이디 ✓"로만 활동한다. 활동명은 인증이 풀릴 때를 위해 남겨 두고 여기서는 숨긴다 */}
        {viewer.profile.threadsHandle ? null : (
          <section className={styles.section} aria-labelledby="set-name">
            <h2 id="set-name" className={styles.sectionTitle}>
              활동명
            </h2>
            <NicknameForm nickname={viewer.profile.nickname} />
          </section>
        )}

        <section id="threads" className={styles.section} aria-labelledby="set-threads">
          <h2 id="set-threads" className={styles.sectionTitle}>
            스레드 아이디 인증
          </h2>
          <ThreadsVerify
            verified={viewer.profile.threadsHandle}
            claim={claim ? { handle: claim.handle, code: claim.code, rejected: !!claim.rejected_at } : null}
            official={official}
          />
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
