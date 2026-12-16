// 글쓴이 표시: 활동명, 스레드 아이디를 인증했으면 "@아이디 ✓"와 스레드 프로필 링크.
import { threadsProfileUrl } from "@/lib/threads";
import styles from "./author-name.module.css";

export function AuthorName({ nickname, threads }: { nickname: string; threads: string | null }) {
  return (
    <span className={styles.author}>
      <span>{nickname}</span>
      {threads ? (
        <a
          href={threadsProfileUrl(threads)}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className={styles.threads}
          aria-label={`스레드 @${threads} (인증됨, 새 창)`}
        >
          @{threads}
          <svg viewBox="0 0 16 16" aria-hidden="true" className={styles.check}>
            <circle cx="8" cy="8" r="8" fill="currentColor" />
            <path d="M4.5 8.2 7 10.6l4.5-5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      ) : null}
    </span>
  );
}
