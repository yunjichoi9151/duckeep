// 프로필 카드(왼쪽): 표지 · 프로필 사진 · 이름 · 깃털 단계 · 스레드 프로필 버튼 · 숫자 세 칸 · 아래 칸(children).
// 깃털(lib: packages/shared/feathers)은 내 글에 다른 회원이 보낸 저장·좋아요 수. 내 정보에서는 다음 단계까지 남은 수도 보여 준다.
// 내 정보(/me)와 다른 회원 프로필(/members/아이디)이 함께 쓴다.
// 이름은 하나만: 스레드를 인증했으면 "@아이디 ✓", 아니면 활동명. 스레드 프로필은 이름이 아니라 아래 버튼으로 연다.
import type { ReactNode } from "react";
import { Avatar, Button } from "@otbon/react";
import { featherLevel } from "@duckeep/shared";
import { ExternalIcon, VerifiedIcon } from "@/components/icons";
import { threadsProfileUrl } from "@/lib/threads";
import styles from "./page.module.css";

export function ProfileCard({
  label,
  nickname,
  threadsHandle,
  avatarUrl,
  posts,
  feathers,
  days,
  owner = false,
  corner,
  children,
}: {
  label: string;
  nickname: string;
  threadsHandle: string | null;
  avatarUrl: string | null;
  posts: number;
  feathers: number;
  days: number;
  /** 내 정보면 다음 단계까지 남은 깃털을 보여 준다 */
  owner?: boolean;
  /** 오른쪽 위(내 정보: 계정 설정 톱니) */
  corner?: ReactNode;
  children?: ReactNode;
}) {
  const level = featherLevel(feathers);
  return (
    <aside className={styles.profile} aria-label={label}>
      {corner ? <span className={styles.settings}>{corner}</span> : null}
      <div className={styles.cover} aria-hidden="true" />
      <div className={styles.who}>
        <Avatar name={nickname} src={avatarUrl ?? undefined} size="xl" isDecorative />
        <h1 className={styles.name}>
          {threadsHandle ? (
            <span className={styles.verified} aria-label={`@${threadsHandle} (스레드 인증됨)`}>
              @{threadsHandle}
              <VerifiedIcon />
            </span>
          ) : (
            nickname
          )}
        </h1>
        <span className={styles.level}>
          <FeatherIcon />
          {level.name}
        </span>
        {owner && level.next ? (
          <span className={styles.levelNext}>
            {level.next}까지 깃털 {level.left}개
          </span>
        ) : null}
        {threadsHandle ? (
          <Button href={threadsProfileUrl(threadsHandle)} isExternal variant="outline" size="sm" iconEnd={<ExternalIcon />}>
            스레드 프로필
          </Button>
        ) : null}
      </div>

      <dl className={styles.stats}>
        <div>
          <dt>올린 글</dt>
          <dd>{posts}</dd>
        </div>
        <div>
          <dt>깃털</dt>
          <dd>{feathers}</dd>
        </div>
        <div>
          <dt>덕킵</dt>
          <dd>{days}일째</dd>
        </div>
      </dl>

      {children}
    </aside>
  );
}

/** 깃털 모양(선) */
function FeatherIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z" />
      <path d="M16 8 2 22" />
      <path d="M17.5 15H9" />
    </svg>
  );
}

/** 가입한 날을 1일째로 센 날수 */
export function daysSince(iso: string): number {
  return Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000) + 1);
}
