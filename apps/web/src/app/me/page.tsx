import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Button, List, ListItem, TextButton } from "@otbon/react";
import { formatPeriod } from "@duckeep/shared";
import { PageShell } from "@/components/page-shell";
import { bragPhotoUrl } from "@/lib/brag";
import { getFandomTags } from "@/lib/content";
import { requireMember } from "@/lib/member";
import { AuthorName } from "@/components/member/author-name";
import { MyWorks } from "@/components/member/my-works";
import { PUSH_ENABLED } from "@/lib/push-config";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";
import { DeleteAccount } from "./delete-account";
import { NicknameForm } from "./nickname-form";
import { ThreadsVerify } from "./threads-verify";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "내 정보", robots: { index: false, follow: false } };
export const instant = false;

export default async function MePage() {
  const [viewer, fandomTags] = await Promise.all([requireMember("/me"), getFandomTags()]);
  const supabase = await createClient();
  const { data: mine } = await supabase
    .from("schedules")
    .select("id, kind, title, starts_on, ends_on, status, moderated_at")
    .eq("author_id", viewer.id)
    .order("starts_on", { ascending: false })
    .limit(100);
  const { data: myBrags } = await supabase
    .from("brags")
    .select("id, photo_paths, moderated_at")
    .eq("author_id", viewer.id)
    .order("created_at", { ascending: false })
    .limit(60);

  return (
    <PageShell>
      <div className={styles.page}>
        {/* 머리: 활동명(인증한 스레드 아이디가 있으면 옆에 @아이디 ✓ — 다른 사람에게 보이는 모양 그대로) */}
        <div className={styles.headBlock}>
          <h1 className={styles.title}>
            <AuthorName nickname={viewer.profile.nickname} threads={viewer.profile.threadsHandle} />
          </h1>
          <p className={styles.help}>내 글에는 이렇게 보여요</p>
        </div>
        {viewer.profile.banned ? (
          <p className={styles.warn} role="alert">
            이용이 정지된 계정이에요. 일정 올리기·좋아요·신고를 쓸 수 없어요. 문의하기로 알려 주세요.
          </p>
        ) : null}

        <section className={styles.section} aria-labelledby="me-schedules">
          <div className={styles.sectionHead}>
            <h2 id="me-schedules" className={styles.sectionTitle}>
              내가 올린 일정
            </h2>
            {viewer.profile.banned ? null : (
              <TextButton href="/schedule/new" size="sm">
                일정 올리기
              </TextButton>
            )}
          </div>
          {mine?.length ? (
            <List aria-label="내가 올린 일정">
              {mine.map((s) => (
                <ListItem
                  key={s.id}
                  href={s.status === "published" ? `/schedule/${s.id}` : `/schedule/${s.id}/edit`}
                  title={s.title}
                  description={formatPeriod(s.starts_on, s.ends_on)}
                  end={
                    s.moderated_at ? (
                      <Badge tone="danger">신고로 가려짐</Badge>
                    ) : s.status !== "published" ? (
                      <Badge tone="warning">비공개</Badge>
                    ) : undefined
                  }
                />
              ))}
            </List>
          ) : (
            <p className={styles.help}>생일카페·팝업·콜라보 일정을 알고 있다면 올려 주세요.</p>
          )}
        </section>

        <section className={styles.section} aria-labelledby="me-brags">
          <div className={styles.sectionHead}>
            <h2 id="me-brags" className={styles.sectionTitle}>
              내 굿즈 자랑
            </h2>
            {viewer.profile.banned ? null : (
              <TextButton href="/brag/new" size="sm">
                자랑하기
              </TextButton>
            )}
          </div>
          {myBrags?.length ? (
            <ul className={styles.thumbs}>
              {myBrags.map((b) => (
                <li key={b.id}>
                  <Link href={`/brag/${b.id}`} className={styles.thumb} aria-label={b.moderated_at ? "신고로 가려진 자랑글" : "내 자랑글"}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={bragPhotoUrl(b.photo_paths[0])} alt="" />
                    {b.moderated_at ? <span className={styles.hidden}>가려짐</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.help}>장식장·최애 굿즈 사진을 올려 보세요.</p>
          )}
        </section>

        {/* 여기부터 설정: 내 활동(위)과 줄로 나눈다 */}
        <hr className={styles.divider} />

        <section className={styles.section} aria-labelledby="me-works">
          <h2 id="me-works" className={styles.sectionTitle}>
            관심 작품
          </h2>
          <MyWorks tags={fandomTags} />
        </section>

        {PUSH_ENABLED ? (
          <section className={styles.section} aria-labelledby="me-notify">
            <h2 id="me-notify" className={styles.sectionTitle}>
              알림
            </h2>
            <p className={styles.help}>새 일정, 아침 9시 브리핑, 시작 10분 전 알림을 받을 수 있어요.</p>
            <div className={styles.row}>
              <Button href="/notifications" variant="outline" size="sm">
                알림 설정
              </Button>
            </div>
          </section>
        ) : null}

        <section className={styles.section} aria-labelledby="me-name">
          <h2 id="me-name" className={styles.sectionTitle}>
            활동명
          </h2>
          <NicknameForm nickname={viewer.profile.nickname} />
        </section>

        <section className={styles.section} aria-labelledby="me-threads">
          <h2 id="me-threads" className={styles.sectionTitle}>
            스레드 아이디 인증
          </h2>
          <ThreadsVerify verified={viewer.profile.threadsHandle} />
        </section>

        <section className={styles.section} aria-labelledby="me-account">
          <h2 id="me-account" className={styles.sectionTitle}>
            계정
          </h2>
          <div className={styles.row}>
            <TextButton href="/saved" size="sm">
              저장 보기
            </TextButton>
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
