"use client";

// 기기·브라우저마다 "앱으로 추가하기" 방법. 바로 설치 창을 띄울 수 있으면 버튼 하나로 끝낸다.
import { useState, useSyncExternalStore } from "react";
import { Button, toast } from "@otbon/react";
import { CopyIcon, ExternalIcon, MoreIcon, ShareIcon } from "@/components/icons";
import { IN_APP_LABEL, openExternalUrl, readBrowserEnv, type BrowserEnv } from "@/lib/browser-env";
import { promptInstall, useCanPromptInstall, useJustInstalled } from "@/lib/install";
import styles from "./install.module.css";

const noSubscribe = () => () => {};
let envCache: BrowserEnv | null = null;
const getEnv = () => (envCache ??= readBrowserEnv());

export function useBrowserEnv(): BrowserEnv | null {
  return useSyncExternalStore(noSubscribe, getEnv, () => null);
}

export function InstallGuide({ onDone }: { onDone?: () => void }) {
  const env = useBrowserEnv();
  const justInstalled = useJustInstalled();
  const body = <InstallGuideBody onDone={onDone} />;
  if (!env || env.standalone || justInstalled) return body;
  // 브라우저는 홈 화면에 이미 추가했는지 알려 주지 않는다(특히 아이폰). 추가해 둔 사람이 헷갈리지 않게 한 줄 덧붙인다
  return (
    <>
      {body}
      <p className={styles.already}>이미 추가했다면 홈 화면의 덕킵 아이콘으로 열어 주세요. 알림은 앱에서 와요.</p>
    </>
  );
}

function InstallGuideBody({ onDone }: { onDone?: () => void }) {
  const env = useBrowserEnv();
  const canPrompt = useCanPromptInstall();
  const justInstalled = useJustInstalled();
  const [busy, setBusy] = useState(false);
  if (!env) return null;

  if (env.standalone || justInstalled) {
    return <p className={styles.done}>덕킵이 이미 앱으로 설치되어 있어요 ✓</p>;
  }

  if (env.inApp) return <InAppSteps env={env} />;

  if (canPrompt) {
    return (
      <div className={styles.oneTap}>
        <Button
          isFullWidth
          isPending={busy}
          onPress={async () => {
            setBusy(true);
            try {
              if (await promptInstall()) {
                toast.show({ message: "덕킵을 추가했어요. 홈 화면에서 열어 보세요", icon: "success" });
                onDone?.();
              }
            } finally {
              setBusy(false);
            }
          }}
        >
          앱으로 추가하기
        </Button>
      </div>
    );
  }

  if (env.platform === "ios") {
    if (env.iosBrowser === "other") {
      return (
        <ol className={styles.steps}>
          <li>
            이 브라우저에서는 추가가 안 될 수 있어요. <b>Safari</b>에서 duckeep.com을 열어요
          </li>
          <li>Safari의 공유 버튼(또는 주소창의 ≡ 메뉴 → 공유)을 눌러 <b>홈 화면에 추가</b>를 골라요</li>
        </ol>
      );
    }
    return (
      <ol className={styles.steps}>
        {env.iosBrowser === "safari" && env.iosVersion !== null && env.iosVersion >= 26 ? (
          // iOS 26 Safari는 공유 버튼이 바로 보이지 않고, 주소창의 ≡(또는 ⋯) 메뉴 안에 있다
          <li>
            주소창의 <b>≡</b>(또는 <b>⋯</b>) 버튼을 누르고 <b>공유</b>를 눌러요
          </li>
        ) : (
          <li>
            {env.iosBrowser === "chrome" ? "주소창 오른쪽의" : "화면 아래(또는 주소창 옆)의"} 공유 버튼
            <span className={styles.icon}>
              <ShareIcon />
            </span>
            을 눌러요
          </li>
        )}
        <li>
          목록에서 <b>홈 화면에 추가</b>를 눌러요. 안 보이면 아래로 내리거나 <b>더 보기</b>를 눌러요
        </li>
        <li>
          {env.iosVersion !== null && env.iosVersion >= 26 ? (
            <>
              <b>웹 앱으로 열기</b>가 켜져 있는지 보고 <b>추가</b>를 눌러요
            </>
          ) : (
            <>
              오른쪽 위 <b>추가</b>를 눌러요
            </>
          )}
        </li>
      </ol>
    );
  }

  if (env.platform === "android") {
    const samsung = env.androidBrowser === "samsung";
    return (
      <ol className={styles.steps}>
        <li>
          {samsung ? "아래 메뉴(≡)" : "오른쪽 위 메뉴"}
          {samsung ? null : (
            <span className={styles.icon}>
              <MoreIcon />
            </span>
          )}
          를 눌러요
        </li>
        <li>
          <b>{samsung ? "현재 페이지 추가 → 홈 화면" : "홈 화면에 추가"}</b>(또는 <b>앱 설치</b>)를 눌러요
        </li>
        <li>
          <b>추가</b>(또는 <b>설치</b>)를 누르면 홈 화면에 덕킵 아이콘이 생겨요
        </li>
      </ol>
    );
  }

  return (
    <ol className={styles.steps}>
      <li>
        크롬·엣지 주소창 오른쪽의 <b>설치</b> 아이콘(모니터 모양)을 누르거나, 메뉴에서 <b>앱 설치</b>를 눌러요
      </li>
      <li>휴대폰에서는 duckeep.com을 열어 같은 안내를 따라 하면 홈 화면에 추가돼요</li>
    </ol>
  );
}

/** 설치하면 좋은 점 */
export function InstallBenefits() {
  return (
    <ul className={styles.benefits}>
      <li>홈 화면 아이콘으로 바로 열려요(주소창 없이 앱처럼)</li>
      <li>관심 작품 새 일정·마감 알림을 받을 수 있어요(아이폰은 추가해야 알림이 와요)</li>
      <li>설치 파일이 없어 용량을 거의 안 차지해요</li>
    </ul>
  );
}

export function copyLink() {
  void navigator.clipboard?.writeText(window.location.origin).then(() => toast.show({ message: "주소를 복사했어요", icon: "success" }));
}

/** 스레드·인스타 같은 앱 안 브라우저: 먼저 Safari·크롬으로 옮긴다(앱 안에서는 홈 화면 추가가 안 된다) */
export function InAppSteps({ env }: { env: BrowserEnv }) {
  const app = IN_APP_LABEL[env.inApp!];
  const browser = env.platform === "ios" ? "Safari" : "크롬";
  const external = typeof window !== "undefined" ? openExternalUrl(env, `${window.location.origin}/install`) : null;
  return (
    <div className={styles.inApp}>
      <p className={styles.inAppText}>
        지금은 {app} 안의 브라우저로 열려 있어요. 홈 화면 추가는 {browser}에서만 돼요.
      </p>
      {external ? (
        <Button href={external} iconStart={<ExternalIcon />} isFullWidth>
          {browser}로 열기
        </Button>
      ) : null}
      <ol className={styles.steps}>
        {env.platform === "ios" ? (
          <>
            <li>
              화면 위나 아래의 <b>⋯</b>(또는 공유 버튼)을 눌러요
            </li>
            <li>
              <b>외부 브라우저에서 열기</b>(또는 <b>Safari로 열기</b>)를 눌러요
            </li>
          </>
        ) : (
          <>
            <li>
              오른쪽 위 <b>⋮</b> 메뉴를 눌러요
            </li>
            <li>
              <b>외부 브라우저에서 열기</b>(또는 <b>Chrome으로 열기</b>)를 눌러요
            </li>
          </>
        )}
        <li>{browser}에서 열린 화면의 안내대로 홈 화면에 추가해요</li>
      </ol>
      <span>
        <button type="button" className={styles.copy} onClick={copyLink}>
          <CopyIcon /> 메뉴가 없으면 주소 복사하기
        </button>
      </span>
    </div>
  );
}
