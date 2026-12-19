import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TopBar } from "@otbon/react";
import { safeNextPath } from "@duckeep/shared";
import { getAdminState } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";
import styles from "../admin.module.css";

export const metadata: Metadata = { title: "관리자 로그인", robots: { index: false, follow: false } };

export const instant = false;

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next: rawNext, error } = await searchParams;
  const next = safeNextPath(rawNext, "/admin");
  const state = await getAdminState();
  if (state?.state === "admin") redirect(next);

  return (
    <div className={styles.shell}>
      <TopBar variant="large" title="관리자 로그인" />
      <main className={styles.main}>
        {/* 비밀번호·메일로 들어왔고 인증 앱 코드만 남았으면 코드 입력부터 */}
        <LoginForm next={next} error={error} startAtCode={state?.state === "mfa"} />
      </main>
    </div>
  );
}
