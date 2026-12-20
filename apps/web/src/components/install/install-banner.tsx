"use client";

// 앱으로 추가하라는 작은 안내(화면 아래에 떠 있는 카드).
//   - 휴대폰(아이폰·안드로이드)에서만, 첫 방문부터. PC에서는 띄우지 않는다(바닥글·계정 메뉴의 "앱으로 추가하기"로 갈 수 있다)
//   - 홈·목록 화면에서만(쓰는 중인 화면, 아래 저장 버튼이 붙은 화면에서는 안 띄운다)
//   - 접속할 때마다 띄운다. "나중에"(✕)는 이번 접속에서만 숨긴다. 이미 홈 화면에서 연 경우는 안 띄운다
//   - 스레드·인스타 같은 앱 안 브라우저: 앱 안에서는 추가가 안 되므로 "Safari·크롬으로 열기"를 권한다
// 바로 설치 창을 띄울 수 있으면(안드로이드 크롬) 버튼 한 번으로, 아니면 아래에서 방법 안내 창을 띄운다.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { BottomSheet, Button, IconButton } from "@otbon/react";
import { CloseIcon } from "@/components/icons";
import { installSnoozed, promptInstall, snoozeInstall, useCanPromptInstall } from "@/lib/install";
import { openExternalUrl } from "@/lib/browser-env";
import { InstallBenefits, InstallGuide, useBrowserEnv } from "./install-guide";
import styles from "./install.module.css";

// 아래에 저장·올리기 버튼이 붙는 상세·쓰기 화면은 빼고, 목록·모아보기 화면에서(알림 화면은 자체 안내가 있다) 띄운다
const SHOW_ON = /^\/(schedule|goods|recommend|saved|me|works|members\/[^/]+|tag\/[^/]+)?$/;

export function InstallBanner() {
  const env = useBrowserEnv();
  const canPrompt = useCanPromptInstall();
  const pathname = usePathname();
  const [eligible, setEligible] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 이 기기에 기억한 미루기 기록을 화면이 열린 뒤 읽는다
    setEligible(!installSnoozed());
  }, []);

  if (!env || hidden || env.standalone) return null;
  if (env.platform === "desktop") return null;
  if (!SHOW_ON.test(pathname)) return null;
  if (!eligible) return null;
  const browser = env.platform === "ios" ? "Safari" : "크롬";

  const later = () => {
    snoozeInstall();
    setHidden(true);
  };

  return (
    <>
      <aside className={styles.banner} aria-label="앱으로 추가하기" data-install-banner>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192.png" alt="" className={styles.appIcon} />
        <div className={styles.bannerText}>
          <b>덕킵을 앱처럼 쓰기</b>
          <span>{env.inApp ? `${browser}에서 열면 홈 화면에 추가하고 알림도 받아요` : "홈 화면에서 바로 열고, 새 일정 알림도 받아요"}</span>
        </div>
        <Button
          size="sm"
          onPress={async () => {
            if (env.inApp) {
              // 바로 여는 주소가 있으면 시도하고, 잠시 뒤에도 이 화면이 그대로면(막혔으면) 방법 안내를 띄운다
              const external = openExternalUrl(env, `${window.location.origin}/install`);
              if (external) {
                window.location.href = external;
                window.setTimeout(() => document.visibilityState === "visible" && setSheet(true), 1200);
              } else setSheet(true);
              return;
            }
            if (canPrompt) {
              if (await promptInstall()) setHidden(true);
            } else setSheet(true);
          }}
        >
          {env.inApp ? (openExternalUrl(env, "https://duckeep.com/install") ? `${browser}로 열기` : "여는 방법") : "추가하기"}
        </Button>
        <IconButton icon={<CloseIcon />} accessibilityLabel="나중에" variant="ghost" size="sm" onPress={later} />
      </aside>
      <BottomSheet isOpen={sheet} onOpenChange={setSheet} title="홈 화면에 덕킵 추가하기" showClose>
        <div className={styles.sheet}>
          <InstallBenefits />
          <InstallGuide onDone={() => setHidden(true)} />
        </div>
      </BottomSheet>
    </>
  );
}
