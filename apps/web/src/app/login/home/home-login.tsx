"use client";

import { useState, useSyncExternalStore } from "react";
import { Banner, Button, OtpField } from "@otbon/react";
import { clearHomeLogin, isIosHomeScreen, pendingHomeLogin } from "@/lib/home-login";
import styles from "../page.module.css";

const noSubscribe = () => () => {};
type View = { home: boolean; code: string; hasPending: boolean };
let cache: View | null = null;
const read = (): View =>
  (cache ??= {
    home: isIosHomeScreen(),
    code: (new URLSearchParams(location.search).get("code") ?? "").replace(/\D/g, "").slice(0, 8),
    hasPending: pendingHomeLogin() !== null,
  });

export function HomeLogin() {
  const view = useSyncExternalStore(noSubscribe, read, () => null);
  if (!view) return null;
  if (!view.home) return <ShowCode code={view.code} />;
  if (!view.hasPending) {
    return (
      <>
        <h1 className={styles.title}>로그인을 다시 시작해 주세요</h1>
        <p className={styles.help}>시간이 지나 로그인 정보가 사라졌어요. 10분 안에 번호를 입력해야 해요.</p>
        <Button href="/login?next=/notifications" isFullWidth>
          다시 로그인하기
        </Button>
      </>
    );
  }
  return <EnterCode initial={view.code} />;
}

/** Safari에서 열린 경우: 번호를 보여 준다 */
function ShowCode({ code }: { code: string }) {
  if (code.length !== 8) {
    return (
      <>
        <h1 className={styles.title}>홈 화면 덕킵에서 로그인해 주세요</h1>
        <p className={styles.help}>이 화면은 홈 화면에 추가한 덕킵에서 로그인할 때 쓰는 화면이에요.</p>
      </>
    );
  }
  return (
    <>
      <h1 className={styles.title}>홈 화면 덕킵으로 돌아가 번호를 입력해 주세요</h1>
      <p className={styles.code} aria-label={`로그인 번호 ${code.split("").join(" ")}`}>
        {code.slice(0, 4)} {code.slice(4)}
      </p>
      <ol className={styles.points}>
        <li>홈 화면의 Duckeep 아이콘을 눌러 돌아가요</li>
        <li>번호 입력 칸에 위 번호를 넣어요(5분 안에)</li>
      </ol>
      <Banner
        tone="warning"
        title="이 번호는 다른 사람에게 알려 주지 마세요"
        description="덕킵은 번호를 물어보지 않아요. 누가 번호를 달라고 하면 이 화면을 닫아 주세요."
      />
    </>
  );
}

/** 홈 화면 덕킵: 번호 입력 */
function EnterCode({ initial }: { initial: string }) {
  const [code, setCode] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(value: string) {
    const pending = pendingHomeLogin();
    if (!pending) {
      setError("시간이 지났어요. 다시 로그인해 주세요.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/home-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: value, verifier: pending.verifier, next: pending.next }),
      });
      const data = (await res.json()) as { redirect?: string };
      if (!res.ok || !data.redirect) {
        setError("번호가 맞지 않거나 시간이 지났어요. 다시 로그인해 주세요.");
        return;
      }
      clearHomeLogin();
      window.location.replace(data.redirect);
    } catch {
      setError("연결이 끊겼어요. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className={styles.title}>Safari에 나온 번호를 입력해 주세요</h1>
      <p className={styles.help}>
        카카오·네이버 로그인이 Safari에서 끝났다면, 그 화면에 8자리 번호가 나와요. 그 번호를 넣으면 이 홈 화면 덕킵에 로그인돼요.
      </p>
      <OtpField
        label="로그인 번호"
        length={8}
        value={code}
        onChange={setCode}
        onComplete={(v) => void submit(v)}
        isInvalid={!!error}
        errorMessage={error ?? undefined}
        isDisabled={busy}
        autoFocus
      />
      <Button onPress={() => void submit(code)} isPending={busy} isDisabled={code.length !== 8} isFullWidth>
        로그인하기
      </Button>
      <Button href="/login?next=/notifications" variant="neutral" isFullWidth>
        처음부터 다시 로그인하기
      </Button>
    </>
  );
}
