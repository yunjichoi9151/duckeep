"use client";

// 운영자 이메일로 로그인 링크를 받아 로그인한다.
// 새 가입은 막혀 있어서(shouldCreateUser: false + 대시보드 설정) 등록된 운영자 계정만 링크를 받는다.
// 링크는 요청한 브라우저에서 열어야 한다(보안을 위해 이 브라우저에 확인값이 저장된다).
import { useState } from "react";
import { Button, TextField } from "@otbon/react";
import { createOperatorClient } from "@/lib/supabase/client";
import styles from "../admin.module.css";

const ERRORS: Record<string, string> = {
  link: "링크가 만료됐거나 다른 브라우저에서 열었어요. 이 브라우저에서 다시 받아 주세요.",
  "not-admin": "운영자 계정이 아니에요.",
};

export function LoginForm({ next, error: initialError }: { next: string; error?: string }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(initialError ? (ERRORS[initialError] ?? null) : null);

  async function sendLink() {
    setPending(true);
    setError(null);
    const supabase = createOperatorClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${window.location.origin}/admin/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    setPending(false);
    // 등록되지 않은 이메일도 같은 안내를 보여 준다(어떤 이메일이 운영자인지 드러내지 않기 위해).
    if (error && error.status !== 400 && error.status !== 422) {
      setError(
        error.status === 429
          ? "메일을 너무 자주 요청했어요. 잠시 후 다시 시도해 주세요."
          : "메일을 보내지 못했어요. 잠시 후 다시 시도해 주세요.",
      );
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <div className={styles.form}>
        <p className={styles.note}>
          {email.trim()}로 로그인 링크를 보냈어요. 메일의 <strong>Sign in</strong>을 이 브라우저에서 눌러 주세요.
        </p>
        <Button variant="ghost" onPress={() => setSent(false)}>
          이메일 다시 입력
        </Button>
      </div>
    );
  }

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        void sendLink();
      }}
    >
      <TextField
        label="이메일"
        type="email"
        autoComplete="email"
        inputMode="email"
        value={email}
        onChange={setEmail}
        isRequired
        size="lg"
      />
      <p className={styles.note}>운영자 이메일이면 로그인 링크를 보내 드려요.</p>
      {error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg" isFullWidth isPending={pending} isDisabled={!email.trim()}>
        로그인 링크 받기
      </Button>
    </form>
  );
}
