// 프로필의 SNS 버튼. 주소를 보고 서비스 아이콘을 고른다(아이콘은 CC0 Simple Icons).
// 아이콘만 보이므로 버튼 이름(운영자가 넣은 이름)은 읽기 도구용으로 단다.
import { siInstagram, siNaver, siThreads, siTiktok, siX, siYoutube, type SimpleIcon } from "simple-icons";
import { ExternalIcon } from "@/components/icons";
import styles from "./social-links.module.css";

const BY_HOST: [RegExp, SimpleIcon][] = [
  [/(^|\.)threads\.(net|com)$/, siThreads],
  [/(^|\.)instagram\.com$/, siInstagram],
  [/(^|\.)(youtube\.com|youtu\.be)$/, siYoutube],
  [/(^|\.)tiktok\.com$/, siTiktok],
  [/(^|\.)(x|twitter)\.com$/, siX],
  [/(^|\.)naver\.(com|me)$/, siNaver],
];

function iconFor(url: string): SimpleIcon | null {
  try {
    const host = new URL(url).hostname;
    return BY_HOST.find(([re]) => re.test(host))?.[1] ?? null;
  } catch {
    return null;
  }
}

export function SocialLinks({ links }: { links: { label: string; url: string }[] }) {
  return (
    <nav aria-label="SNS" className={styles.links}>
      {links.map((l) => {
        const icon = iconFor(l.url);
        return (
          <a
            key={l.url}
            href={l.url}
            className={styles.link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={l.label}
            title={l.label}
          >
            {icon ? (
              <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" focusable="false">
                <path d={icon.path} />
              </svg>
            ) : (
              <ExternalIcon />
            )}
          </a>
        );
      })}
    </nav>
  );
}
