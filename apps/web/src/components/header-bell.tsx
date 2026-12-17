"use client";

// 머리글의 알림 종. 알림함(/notifications)으로 가고, 안 읽은 알림이 있으면 오른쪽 위에 초록 점.
// 알림함을 열어 읽음으로 바꾸면 INBOX_READ_EVENT로 점을 지운다.
import { useEffect, useState } from "react";
import { IconButton } from "@otbon/react";
import { BellIcon } from "@/components/icons";
import { browserClient, useMember } from "@/components/member/use-member";
import styles from "./header-bell.module.css";

export const INBOX_READ_EVENT = "duckeep:inbox-read";

export function HeaderBell() {
  const { userId } = useMember();
  const [unread, setUnread] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    const check = () =>
      browserClient()
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .is("read_at", null)
        .then(({ count }) => {
          if (alive) setUnread((count ?? 0) > 0);
        });
    void check();
    const clear = () => setUnread(false);
    window.addEventListener(INBOX_READ_EVENT, clear);
    window.addEventListener("focus", check);
    return () => {
      alive = false;
      window.removeEventListener(INBOX_READ_EVENT, clear);
      window.removeEventListener("focus", check);
    };
  }, [userId]);

  return (
    <span className={styles.wrap}>
      <IconButton href="/notifications" icon={<BellIcon />} accessibilityLabel={unread && userId ? "알림 (새 알림 있음)" : "알림"} variant="ghost" />
      {unread && userId ? <span className={styles.dot} aria-hidden="true" /> : null}
    </span>
  );
}
