import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TopBar } from "@otbon/react";
import { safeNextPath } from "@duckeep/shared";
import { getAdmin } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";
import styles from "../admin.module.css";

export const metadata: Metadata = { title: "관리자 로그인", robots: { index: false, follow: false } };

export const instant = false;

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next: rawNext, error } = await searchParams;
  const next = safeNextPath(rawNext, "/admin");
  if (await getAdmin()) redirect(next);

  return (
    <div className={styles.shell}>
      <TopBar variant="large" title="관리자 로그인" />
      <main className={styles.main}>
        <LoginForm next={next} error={error} />
      </main>
    </div>
  );
}
