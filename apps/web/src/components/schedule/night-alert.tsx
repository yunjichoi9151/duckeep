"use client";

// 밤에 울리는 일정(10분 전 알림이 밤 10시~아침 9시)을 저장하면 알림을 받을지 묻는다.
// 저장은 먼저 해 두고, "알림 받기"를 고르면 그 일정에만 밤 알림을 켠다. 고르지 않으면 저장만 한다.
// 알림을 실제로 받을 수 있는 회원(로그인 + 이 기기 알림 허용)에게만 묻는다.
import { useState, type ReactNode } from "react";
import { Dialog, Switch, toast } from "@otbon/react";
import { useMember } from "@/components/member/use-member";
import { PUSH_ENABLED } from "@/lib/push-config";
import { nightAlertTime, nightLabel } from "@/lib/night-alert";
import { savedSchedules } from "@/lib/saved";

const canAlert = () => typeof Notification !== "undefined" && Notification.permission === "granted";

/** 저장 직후 부른다. 밤 일정이면 묻는 창을 띄운다 */
export function useNightAlertAsk(): { ask: (id: number, startsAt: string | null | undefined) => boolean; dialog: ReactNode } {
  const { userId } = useMember();
  const [target, setTarget] = useState<{ id: number; time: string } | null>(null);

  const ask = (id: number, startsAt: string | null | undefined) => {
    const time = nightAlertTime(startsAt);
    if (!PUSH_ENABLED || !userId || !time || !canAlert()) return false;
    setTarget({ id, time });
    return true;
  };

  const dialog = (
    <Dialog
      isOpen={!!target}
      onOpenChange={(o) => {
        if (!o) setTarget(null);
      }}
      variant="confirm"
      title="밤에 알림을 받을까요?"
      description={target ? `시작 10분 전 알림이 ${nightLabel(target.time)}에 울려요. 저장은 이미 해 뒀어요.` : undefined}
      confirmLabel="알림 받기"
      cancelLabel="저장만 할게요"
      onConfirm={() => {
        if (target) savedSchedules.update(target.id, { nightAlert: true });
        toast.show({ message: "밤에도 알려 드릴게요", icon: "success" });
      }}
    />
  );
  return { ask, dialog };
}

/** 저장한 밤 일정에서 나중에 알림을 켜고 끄는 스위치. 밤 일정이 아니거나 로그인 전이면 그리지 않는다 */
export function NightAlertSwitch({ id, startsAt }: { id: number; startsAt: string | null }) {
  const { userId } = useMember();
  const list = savedSchedules.useList();
  const item = list.find((i) => i.id === id);
  const time = nightAlertTime(startsAt);
  if (!PUSH_ENABLED || !userId || !item || !time) return null;
  return (
    <Switch isSelected={!!item.nightAlert} onChange={(v) => savedSchedules.update(id, { nightAlert: v })}>
      {`${nightLabel(time)} 알림 받기`}
    </Switch>
  );
}
