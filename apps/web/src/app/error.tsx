"use client";

// 화면을 그리다 오류가 나면 보이는 화면. 오류는 자동으로 기록하고, 다시 시도·홈·오류 알리기를 둔다.
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Button, EmptyState, TextButton } from "@otbon/react";
import { reportClientError } from "@/lib/report-error";
import styles from "./error.module.css";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const path = usePathname();
  // 새 배포가 나온 뒤 옛 화면이 옛 파일을 찾다 난 오류면, 묻지 않고 한 번 새로 불러온다(같은 화면에서 1분에 한 번까지)
  useEffect(() => {
    if (!isStaleBuildError(error)) return;
    try {
      const key = `duckeep:reload:${path}`;
      const at = Number(sessionStorage.getItem(key) ?? 0);
      if (Date.now() - at < 60_000) return;
      sessionStorage.setItem(key, String(Date.now()));
    } catch {
      return;
    }
    window.location.reload();
  }, [error, path]);

  useEffect(() => {
    const digest = error instanceof Error && "digest" in error ? ` (${String((error as { digest?: string }).digest)})` : "";
    reportClientError(error instanceof Error ? Object.assign(new Error(`${error.message}${digest}`), { stack: error.stack }) : error, "화면");
  }, [error]);

  return (
    <main className={styles.wrap}>
      <EmptyState
        title="화면을 불러오지 못했어요"
        description="잠시 후 다시 시도해 주세요. 계속 이러면 알려 주시면 바로 고칠게요."
        action={
          <div className={styles.actions}>
            <Button onPress={() => retry()}>다시 시도</Button>
            <TextButton href={`/contact?kind=bug&page=${encodeURIComponent(path ?? "/")}`}>오류 알리기</TextButton>
            <TextButton href="/" variant="neutral">
              홈으로
            </TextButton>
          </div>
        }
      />
    </main>
  );
}

/** 옛 배포의 파일·데이터를 못 찾아서 난 오류(새로 불러오면 낫는 것) */
function isStaleBuildError(error: unknown) {
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return /ChunkLoadError|Loading (CSS )?chunk|dynamically imported module|Importing a module script failed|Failed to fetch|Load failed|NetworkError|Failed to find Server Action|was not found on the server|UnrecognizedAction|deployment|React error #412|Connection closed/i.test(text);
}
