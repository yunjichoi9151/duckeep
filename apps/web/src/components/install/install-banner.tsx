"use client";

// 앱으로 추가하라는 작은 안내(화면 아래에 떠 있는 카드). 너무 자주 묻지 않게:
//   - 두 번째 날 들어왔거나, 일정·게시물을 하나라도 저장했을 때부터
//   - 홈·목록 화면에서만(쓰는 중인 화면, 아래 저장 버튼이 붙은 화면에서는 안 띄운다)
//   - "나중에"를 누르면 2주 뒤 다시, 세 번 넘기면 더 묻지 않는다
//   - 이미 설치했거나, 앱 안 브라우저(스레드·인스타 등), 설치가 안 되는 PC 브라우저면 안 띄운다
// 바로 설치 창을 띄울 수 있으면(안드로이드·PC 크롬) 버튼 한 번으로, 아니면 아래에서 방법 안내 창을 띄운다.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { BottomSheet, Button, IconButton } from "@otbon/react";
import { CloseIcon } from "@/components/icons";
import { installSnoozed, promptInstall, recordVisitDay, snoozeInstall, useCanPromptInstall, visitDays } from "@/lib/install";
import { savedPosts, savedSchedules } from "@/lib/saved";
import { InstallBenefits, InstallGuide, useBrowserEnv } from "./install-guide";
import styles from "./install.module.css";

const SHOW_ON = /^\/(schedule|goods|recommend|saved|me)?$/;

export function InstallBanner() {
  const env = useBrowserEnv();
  const canPrompt = useCanPromptInstall();
  const pathname = usePathname();
  const saved = savedSchedules.useList().length + savedPosts.useList().length;
  const [eligible, setEligible] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    recordVisitDay();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 이 기기에 기억한 방문·미루기 기록을 화면이 열린 뒤 읽는다
    setEligible(!installSnoozed() && visitDays() >= 2);
  }, []);

  if (!env || hidden || env.standalone || env.inApp) return null;
  if (env.platform === "desktop" && !canPrompt) return null;
  if (!SHOW_ON.test(pathname)) return null;
  if (!(eligible || (saved > 0 && !installSnoozed()))) return null;

  const later = () => {
    snoozeInstall();
    setHidden(true);
  };

  return (
    <>
      <aside className={styles.banner} aria-label="앱으로 추가하기">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192.png" alt="" className={styles.appIcon} />
        <div className={styles.bannerText}>
          <b>덕킵을 앱처럼 쓰기</b>
          <span>홈 화면에서 바로 열고, 새 일정 알림도 받아요</span>
        </div>
        <Button
          size="sm"
          onPress={async () => {
            if (canPrompt) {
              if (await promptInstall()) setHidden(true);
            } else setSheet(true);
          }}
        >
          추가하기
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
