"use client";

// 맨 바깥(레이아웃)까지 오류가 나면 보이는 화면. 스타일이 안 불러와질 수도 있어 최소한으로 그린다.
import { useEffect } from "react";
import { reportClientError } from "@/lib/report-error";

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => reportClientError(error, "전체"), [error]);
  return (
    <html lang="ko">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", textAlign: "center", padding: 24 }}>
        <div>
          <p style={{ fontSize: 18, fontWeight: 700, margin: "0 0 8px" }}>화면을 불러오지 못했어요</p>
          <p style={{ color: "#666", margin: "0 0 20px" }}>잠시 후 다시 시도해 주세요.</p>
          <button type="button" onClick={() => retry()} style={{ padding: "10px 18px", borderRadius: 10, border: 0, background: "#5aa34c", color: "#fff", fontSize: 15 }}>
            다시 시도
          </button>
        </div>
      </body>
    </html>
  );
}
