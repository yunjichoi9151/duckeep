"use client";

// 맨 바깥(레이아웃)까지 오류가 나면 보이는 화면. 스타일이 안 불러와질 수도 있어 최소한으로 그린다.
import { useEffect } from "react";
import { reportClientError } from "@/lib/report-error";

/** 새 배포·연결 문제로 난 오류(새로 불러오면 낫는 것) */
const RELOADABLE = /ChunkLoadError|Loading (CSS )?chunk|dynamically imported module|Importing a module script failed|Failed to fetch|Load failed|NetworkError|Failed to find Server Action|deployment|RSC payload/i;

export default function GlobalError({ error }: { error: unknown }) {
  useEffect(() => {
    const e = error instanceof Error ? error : null;
    const digest = e && "digest" in e ? ` (${String((e as { digest?: string }).digest)})` : "";
    reportClientError(e ? Object.assign(new Error(`${e.message}${digest}`), { stack: e.stack }) : error, "전체");
    // 새로 불러오면 낫는 오류면 묻지 않고 한 번 새로 불러온다(1분에 한 번까지)
    if (!RELOADABLE.test(e ? `${e.name} ${e.message}` : String(error))) return;
    try {
      const at = Number(sessionStorage.getItem("duckeep:reload:global") ?? 0);
      if (Date.now() - at < 60_000) return;
      sessionStorage.setItem("duckeep:reload:global", String(Date.now()));
    } catch {
      return;
    }
    window.location.reload();
  }, [error]);
  return (
    <html lang="ko" style={{ colorScheme: "light" }}>
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", textAlign: "center", padding: 24, background: "#fff", color: "#1d1d1f" }}>
        <div>
          <p style={{ fontSize: 18, fontWeight: 700, margin: "0 0 8px" }}>화면을 불러오지 못했어요</p>
          <p style={{ color: "#666", margin: "0 0 20px" }}>잠시 후 다시 시도해 주세요.</p>
          <button type="button" onClick={() => window.location.reload()} style={{ padding: "10px 18px", borderRadius: 10, border: 0, background: "#5aa34c", color: "#fff", fontSize: 15 }}>
            다시 시도
          </button>
        </div>
      </body>
    </html>
  );
}
