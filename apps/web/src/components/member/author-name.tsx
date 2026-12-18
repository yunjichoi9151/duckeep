// 글쓴이 표시. 이름은 하나만 보인다:
//   스레드 아이디를 인증했으면 "@아이디 ✓"(누르면 스레드 프로필), 아니면 활동명.
//   활동명에는 @를 쓸 수 없고 인증된 아이디는 남이 활동명으로 쓸 수 없어, 둘이 겹쳐 보이지 않는다.
// avatar를 넘기면 이름 앞에 프로필 사진(없으면 첫 글자)을 둔다.
import { threadsProfileUrl } from "@/lib/threads";
import styles from "./author-name.module.css";

export function AuthorName({
  nickname,
  threads,
  avatar,
  avatarSize = 24,
}: {
  nickname: string;
  threads: string | null;
  /** 프로필 사진 주소. undefined면 사진 칸을 두지 않는다 */
  avatar?: string | null;
  avatarSize?: number;
}) {
  const shown = threads ? `@${threads}` : nickname;
  return (
    <span className={styles.author}>
      {avatar !== undefined ? (
        avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatar} alt="" className={styles.avatar} style={{ width: avatarSize, height: avatarSize }} />
        ) : (
          <span className={styles.avatar} style={{ width: avatarSize, height: avatarSize, fontSize: Math.round(avatarSize * 0.45) }} aria-hidden="true">
            {(threads ?? nickname).slice(0, 1).toUpperCase()}
          </span>
        )
      ) : null}
      {threads ? (
        <a
          href={threadsProfileUrl(threads)}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className={styles.threads}
          aria-label={`${shown} (스레드 인증됨, 새 창)`}
        >
          {shown}
          <svg viewBox="0 0 16 16" aria-hidden="true" className={styles.check}>
            <circle cx="8" cy="8" r="8" fill="currentColor" />
            <path d="M4.5 8.2 7 10.6l4.5-5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      ) : (
        <span className={styles.name}>{shown}</span>
      )}
    </span>
  );
}
