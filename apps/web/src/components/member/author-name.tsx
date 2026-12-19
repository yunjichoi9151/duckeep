// 글쓴이 표시. 이름은 하나만 보인다:
//   스레드 아이디를 인증했으면 "@아이디 ✓", 아니면 활동명.
//   활동명에는 @를 쓸 수 없고 인증된 아이디는 남이 활동명으로 쓸 수 없어, 둘이 겹쳐 보이지 않는다.
// userId를 넘기면 이름을 누를 때 그 회원의 덕킵 프로필(/members/아이디)로 간다. 스레드 프로필은 그 화면에서 따로 연다.
// avatar를 넘기면 이름 앞에 프로필 사진(없으면 첫 글자)을 둔다.
import Link from "next/link";
import { DuckLevel } from "@/components/feather/duck-level";
import { featherLevelName } from "@/lib/feather-name";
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
  /** 깃털 단계(1~6). 프로필 사진이 있으면 사진 왼쪽 위에 오리 표시, 없으면 이름 앞에 작은 오리 */
  levelStep?: number;
}) {
  const shown = threads ? `@${threads}` : nickname;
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
          <span className={styles.avatarBadge} title={featherLevelName(levelStep)}>
            <DuckLevel step={levelStep} size={Math.max(14, Math.round(avatarSize * 0.62))} />
          </span>
        ) : null}
        </span>
      ) : levelStep ? (
        <span className={styles.nameDuck} title={featherLevelName(levelStep)}>
          <DuckLevel step={levelStep} size={18} />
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
 * 스레드 인증 회원은 "@아이디 ✓", 아니면 활동명.
 */
export function AuthorText({ nickname, threads }: { nickname: string | null; threads: string | null }) {
  if (!threads) return <>{nickname ?? "회원"}</>;
  return (
    <span className={styles.inline} aria-label={`@${threads} (스레드 인증됨)`}>
      @{threads}
      <svg viewBox="0 0 16 16" aria-hidden="true" className={styles.check}>
        <circle cx="8" cy="8" r="8" fill="currentColor" />
        <path d="M4.5 8.2 7 10.6l4.5-5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
