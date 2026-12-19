// 글쓴이 표시. 이름은 하나만 보인다:
//   스레드 아이디를 인증했으면 "아이디 ✓", 아니면 활동명. @는 붙이지 않고 체크 표시로 인증 회원임을 알린다.
//   인증된 아이디는 남이 활동명으로 쓸 수 없어, 체크 없는 같은 이름이 인증 회원처럼 보이지 않는다.
// userId를 넘기면 이름을 누를 때 그 회원의 덕킵 프로필(/members/아이디)로 간다. 스레드 프로필은 그 화면에서 따로 연다.
// avatar를 넘기면 이름 앞에 프로필 사진(없으면 첫 글자)을 둔다.
// levelStep을 넘기면 프로필 사진 오른쪽 아래에 깃털 단계 얼굴 배지를 작게 겹친다. 사진 칸이 없는 곳(avatar 생략)에서는 단계를 보이지 않는다.
import Link from "next/link";
import { DuckFace } from "@/components/feather/duck-level";
import styles from "./author-name.module.css";

export function AuthorName({
  nickname,
  threads,
  userId,
  avatar,
  avatarSize = 24,
  levelStep,
}: {
  nickname: string;
  threads: string | null;
  /** 회원 id. 있으면 이름이 덕킵 프로필 링크가 된다 */
  userId?: string | null;
  /** 프로필 사진 주소. undefined면 사진 칸을 두지 않는다 */
  avatar?: string | null;
  avatarSize?: number;
  /** 깃털 단계(1~6). 사진 오른쪽 아래 작은 오리 얼굴 배지(사진 칸이 있을 때만) */
  levelStep?: number;
}) {
  const shown = threads ?? nickname;
  return (
    <span className={styles.author}>
      {avatar !== undefined ? (
        <span className={styles.avatarWrap}>
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatar} alt="" className={styles.avatar} style={{ width: avatarSize, height: avatarSize }} />
          ) : (
            <span className={styles.avatar} style={{ width: avatarSize, height: avatarSize, fontSize: Math.round(avatarSize * 0.45) }} aria-hidden="true">
              {(threads ?? nickname).slice(0, 1).toUpperCase()}
            </span>
          )}
          {levelStep ? (
            <span className={styles.levelBadge}>
              <DuckFace step={levelStep} size={Math.max(12, Math.round(avatarSize * 0.55))} />
            </span>
          ) : null}
        </span>
      ) : null}
      {(() => {
        const label = (
          <>
            {shown}
            {threads ? (
              <svg viewBox="0 0 16 16" aria-hidden="true" className={styles.check}>
                <circle cx="8" cy="8" r="8" fill="currentColor" />
                <path d="M4.5 8.2 7 10.6l4.5-5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : null}
          </>
        );
        const cls = threads ? styles.threads : styles.name;
        return userId ? (
          <Link href={`/members/${userId}`} className={`${cls} ${styles.link}`} aria-label={threads ? `${shown} (스레드 인증됨) 프로필` : `${shown} 프로필`}>
            {label}
          </Link>
        ) : (
          <span className={cls}>{label}</span>
        );
      })()}
    </span>
  );
}

/**
 * 카드 안처럼 이미 링크로 감싼 곳에서 쓰는 글쓴이 글자(링크 없음). AuthorName과 같은 규칙:
 * 스레드 인증 회원은 "아이디 ✓", 아니면 활동명.
 */
export function AuthorText({ nickname, threads }: { nickname: string | null; threads: string | null }) {
  if (!threads) return <>{nickname ?? "회원"}</>;
  return (
    <span className={styles.inline} aria-label={`${threads} (스레드 인증됨)`}>
      {threads}
      <svg viewBox="0 0 16 16" aria-hidden="true" className={styles.check}>
        <circle cx="8" cy="8" r="8" fill="currentColor" />
        <path d="M4.5 8.2 7 10.6l4.5-5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
