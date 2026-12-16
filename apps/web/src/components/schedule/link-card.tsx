"use client";

// 바깥 링크를 노션 북마크처럼: 사이트 아이콘(파비콘) + 계정·사이트 이름 + 주소.
// 아이콘은 그 사이트가 직접 내건 파비콘을 불러와 쓴다(로고를 따로 그려 넣지 않는다). 눌렀는지 센다.
import { track } from "@/components/post/track";
import styles from "./link-card.module.css";

type Track = { scheduleId: number; placeId?: number };

const SITES: { host: RegExp; name: string; account?: (path: string[]) => string | null }[] = [
  { host: /(^|\.)(x|twitter)\.com$/, name: "X", account: (p) => (p[0] && !["i", "home", "search", "hashtag"].includes(p[0]) ? `@${p[0]}` : null) },
  { host: /(^|\.)instagram\.com$/, name: "Instagram", account: (p) => (p[0] && !["p", "reel", "explore", "stories"].includes(p[0]) ? `@${p[0]}` : null) },
  { host: /(^|\.)threads\.(net|com)$/, name: "Threads", account: (p) => (p[0]?.startsWith("@") ? p[0] : null) },
  { host: /(^|\.)youtube\.com$/, name: "YouTube", account: (p) => (p[0]?.startsWith("@") ? p[0] : null) },
  { host: /(^|\.)blog\.naver\.com$/, name: "네이버 블로그", account: (p) => p[0] ?? null },
  { host: /(^|\.)map\.naver\.com$|^naver\.me$/, name: "네이버 지도" },
  { host: /(^|\.)google\.[a-z.]+$|^maps\.app\.goo\.gl$|^goo\.gl$/, name: "구글 지도" },
];

function describe(url: string): { host: string; name: string; account: string | null } {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    const path = u.pathname.split("/").filter(Boolean).map(decodeURIComponent);
    const site = SITES.find((s) => s.host.test(host));
    return { host, name: site?.name ?? host, account: site?.account?.(path) ?? null };
  } catch {
    return { host: url, name: url, account: null };
  }
}

function Favicon({ host }: { host: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`}
      alt=""
      width={20}
      height={20}
      className={styles.icon}
      loading="lazy"
    />
  );
}

const onClick = (t: Track) => track(t.placeId ? { kind: "route", placeId: t.placeId, scheduleId: t.scheduleId } : { kind: "click", scheduleId: t.scheduleId });

/** 북마크 카드: 공식 공지 같은 링크 하나 */
export function LinkCard({ href, label, ...t }: { href: string; label?: string } & Track) {
  const d = describe(href);
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={styles.card} onClick={() => onClick(t)}>
      <Favicon host={d.host} />
      <span className={styles.body}>
        <span className={styles.title}>{d.account ?? label ?? d.name}</span>
        <span className={styles.sub}>{d.account ? `${d.name} · ${d.host}` : d.host}</span>
      </span>
    </a>
  );
}

/** 작은 링크 칩: 길찾기(네이버 지도·구글 지도) */
export function LinkChip({ href, ...t }: { href: string } & Track) {
  const d = describe(href);
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={styles.chip} onClick={() => onClick(t)}>
      <Favicon host={d.host} />
      <span>{d.name}</span>
    </a>
  );
}
