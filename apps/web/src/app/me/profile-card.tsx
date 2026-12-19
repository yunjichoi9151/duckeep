// 프로필 카드(왼쪽): 표지 · 프로필 사진 · 이름 · 깃털 단계 · 스레드 프로필 버튼 · 숫자 세 칸 · 아래 칸(children).
// 깃털(lib: packages/shared/feathers)은 내 글에 다른 회원이 보낸 저장·좋아요 수. 내 정보에서는 다음 단계까지 남은 수도 보여 준다.
// 내 정보(/me)와 다른 회원 프로필(/members/아이디)이 함께 쓴다.
// 이름은 하나만: 스레드를 인증했으면 "아이디 ✓", 아니면 활동명. 스레드 프로필은 이름이 아니라 아래 버튼으로 연다.
import type { ReactNode } from "react";
import { Avatar, Button } from "@otbon/react";
import { FEATHER_DAILY_POST_CAP, FEATHER_LEVELS, FEATHER_RULES, OPERATOR_LEVEL, featherLevel } from "@duckeep/shared";
import { DuckFace, DuckLevel } from "@/components/feather/duck-level";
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
  operator = false,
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
  /** 운영자 계정이면 단계 대신 운영자 오리 */
  operator?: boolean;
  days: number;
  /** 내 정보면 다음 단계까지 남은 깃털을 보여 준다 */
  owner?: boolean;
  /** 오른쪽 위(내 정보: 계정 설정 톱니) */
  corner?: ReactNode;
  children?: ReactNode;
}) {
  const level = featherLevel(feathers);
  const step = operator ? OPERATOR_LEVEL.step : level.step;
  return (
    <aside className={styles.profile} aria-label={label}>
      {corner ? <span className={styles.settings}>{corner}</span> : null}
      <div className={styles.cover} aria-hidden="true" />
      <div className={styles.who}>
        {/* 프로필 사진 오른쪽 아래에 깃털 단계 얼굴 배지(글쓴이 표시와 같은 자리) */}
        <span className={styles.avatarWrap}>
          <Avatar name={nickname} src={avatarUrl ?? undefined} size="xl" isDecorative />
          <span className={styles.levelBadge}>
            <DuckFace step={step} size={28} />
          </span>
        </span>
        <h1 className={styles.name}>
          {threadsHandle ? (
            <span className={styles.verified} aria-label={`${threadsHandle} (스레드 인증됨)`}>
              {threadsHandle}
              <VerifiedIcon />
            </span>
          ) : (
            nickname
          )}
        </h1>
        {threadsHandle ? (
          <Button href={threadsProfileUrl(threadsHandle)} isExternal variant="outline" size="sm" iconEnd={<ExternalIcon />}>
            스레드 프로필
          </Button>
        ) : null}
      </div>

      {/* 깃털 단계: 지금 단계의 오리 전신 · 단계 이름 · 다음 단계까지 막대. 운영자는 단계 밖의 운영자 오리 */}
      <div className={styles.levelCard}>
        <span className={styles.levelDuck}>
          <DuckLevel step={step} size={84} decorative />
        </span>
        <span className={styles.levelText}>
          <span className={styles.levelStep}>
            {operator ? "운영자" : `Lv.${level.step}`} · 깃털 {feathers.toLocaleString("ko-KR")}
          </span>
          <b className={styles.levelName}>{operator ? OPERATOR_LEVEL.name : level.name}</b>
          {operator ? (
            <span className={styles.levelNext}>덕킵을 꾸려 가는 오리예요</span>
          ) : (
            <>
              <span className={styles.levelBar} role="progressbar" aria-label="다음 단계까지" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level.progress * 100)}>
                <span style={{ width: `${Math.max(4, level.progress * 100)}%` }} />
              </span>
              <span className={styles.levelNext}>{level.next ? `${level.next}까지 깃털 ${level.left}개` : "가장 높은 단계예요"}</span>
            </>
          )}
        </span>
      </div>
      {owner ? (
        <details className={styles.featherHelp}>
          <summary>
            <FeatherIcon />
            깃털 모으는 법
          </summary>
          {/* 오리가 자라는 6단계: 지난 단계는 또렷하게, 아직인 단계는 흐리게 */}
          <ol className={styles.ladder}>
            {FEATHER_LEVELS.map((l, i) => (
              <li key={l.name} title={`${l.name} · 깃털 ${l.min.toLocaleString("ko-KR")}개부터`} aria-label={`${l.name}, 깃털 ${l.min}개부터`} data-reached={operator || i < level.step ? "" : undefined} aria-current={!operator && i + 1 === level.step ? "step" : undefined}>
                <DuckLevel step={i + 1} size={40} decorative />
                <small aria-hidden="true">{l.min.toLocaleString("ko-KR")}</small>
              </li>
            ))}
          </ol>
          {/* 두 묶음: 글을 올릴 때(하루 한도 있음) · 반응을 받을 때. 숫자는 오른쪽 초록 칩 */}
          {([
            ["post", "글을 올리면", `하루 ${FEATHER_DAILY_POST_CAP}개까지`],
            ["reaction", "반응을 받으면", "한도 없음"],
          ] as const).map(([group, title, note]) => (
            <section key={group} className={styles.featherGroup}>
              <h3>
                {title}
                <small>{note}</small>
              </h3>
              <ul>
                {FEATHER_RULES.filter((r) => r.group === group).map((r) => (
                  <li key={r.label}>
                    <span>{r.label}</span>
                    <b>+{r.feathers}</b>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p>가려지거나 지운 글로 받은 깃털은 빠져요.</p>
        </details>
      ) : null}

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
