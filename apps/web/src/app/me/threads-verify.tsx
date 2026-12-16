"use client";

// 스레드 아이디 인증(선택). 원하는 회원은 문의하기로 활동명과 스레드 아이디를 보내고, 운영자가 확인해 붙인다.
// 인증되면 내가 올린 일정·자랑에 "@아이디 ✓"와 스레드 프로필 링크가 붙는다. 회원은 언제든 뗄 수 있다.
import { useState } from "react";
import { Badge, Button, TextButton, toast } from "@otbon/react";
import { ExternalIcon } from "@/components/icons";
import { threadsProfileUrl } from "@/lib/threads";
import { removeThreadsHandle } from "./actions";
import styles from "./page.module.css";

export function ThreadsVerify({ verified }: { verified: string | null }) {
  const [busy, setBusy] = useState(false);

  if (!verified) {
    return (
      <div className={styles.threads}>
        <p className={styles.help}>
          스레드 아이디를 인증하면 내가 올린 일정·자랑에 &lsquo;@아이디 ✓&rsquo;와 스레드 프로필 링크가 붙어요. 원하면 문의하기로 활동명과 스레드
          아이디를 보내 주세요. 운영자가 확인하고 붙여 드려요.
        </p>
        <div>
          <TextButton href="/contact" size="sm">
            문의하기로 인증 요청
          </TextButton>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.threads}>
      <p className={styles.row}>
        <Badge tone="success">인증됨</Badge>
        <TextButton href={threadsProfileUrl(verified)} isExternal size="sm" iconEnd={<ExternalIcon />}>
          @{verified}
        </TextButton>
      </p>
      <p className={styles.help}>내가 올린 일정·자랑에 스레드 아이디와 프로필 링크가 보여요.</p>
      <div>
        <Button
          variant="ghost"
          size="sm"
          isPending={busy}
          onPress={async () => {
            setBusy(true);
            try {
              await removeThreadsHandle();
              toast.show({ message: "스레드 아이디를 뗐어요", icon: "success" });
            } catch {
              toast.show({ message: "떼지 못했어요. 잠시 후 다시 시도해 주세요", icon: "error" });
            } finally {
              setBusy(false);
            }
          }}
        >
          인증 해제
        </Button>
      </div>
    </div>
  );
}
