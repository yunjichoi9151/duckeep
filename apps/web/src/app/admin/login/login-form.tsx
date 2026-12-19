"use client";

// 관리자 로그인.
//   기본: 이메일 + 비밀번호 → (인증 앱을 등록했으면) 인증 앱의 6자리 코드
//   예비: 이메일로 로그인 링크 받기(비밀번호를 아직 안 정했거나 잊었을 때). 링크는 요청한 브라우저에서 열어야 한다.
// 새 가입은 막혀 있어서(shouldCreateUser: false + 대시보드 설정) 등록된 운영자 계정만 들어온다.
// 어떤 이메일이 운영자인지 드러나지 않게, 틀린 이메일·비밀번호는 같은 안내를 보여 준다.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, TextButton, TextField } from "@otbon/react";
import { isAdminClaims } from "@duckeep/shared";
import { createOperatorClient } from "@/lib/supabase/client";
import styles from "../admin.module.css";

const ERRORS: Record<string, string> = {
  link: "링크가 만료됐거나 다른 브라우저에서 열었어요. 이 브라우저에서 다시 받아 주세요.",
  "not-admin": "운영자 계정이 아니에요.",
};

type Step = "password" | "code" | "link" | "sent";

export function LoginForm({ next, error: initialError, startAtCode }: { next: string; error?: string; startAtCode?: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(startAtCode ? "code" : "password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(initialError ? (ERRORS[initialError] ?? null) : null);

  const done = () => {
    router.replace(next);
    router.refresh();
  };

  /** 로그인 뒤: 운영자인지, 인증 앱 코드가 필요한지 본다 */
  async function afterSignIn() {
    const supabase = createOperatorClient();
    const { data } = await supabase.auth.getClaims();
    if (!isAdminClaims(data?.claims)) {
      await supabase.auth.signOut();
      setError(ERRORS["not-admin"]);
      return;
    }
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
      setStep("code");
      return;
    }
    done();
  }

  async function signIn() {
    setPending(true);
    setError(null);
    const { error } = await createOperatorClient().auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setPending(false);
      setError(error.status === 429 ? "너무 여러 번 시도했어요. 잠시 후 다시 해 주세요." : "이메일이나 비밀번호가 맞지 않아요.");
      return;
    }
    await afterSignIn();
    setPending(false);
  }

  async function verifyCode() {
    setPending(true);
    setError(null);
    const supabase = createOperatorClient();
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const factor = factors?.totp.find((f) => f.status === "verified");
    if (!factor) {
      setPending(false);
      done();
      return;
    }
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.trim() });
    setPending(false);
    if (error) {
      setError(error.status === 429 ? "너무 여러 번 시도했어요. 잠시 후 다시 해 주세요." : "코드가 맞지 않아요. 인증 앱의 지금 코드를 넣어 주세요.");
      setCode("");
      return;
    }
    done();
  }

  async function sendLink() {
    setPending(true);
    setError(null);
    const { error } = await createOperatorClient().auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${window.location.origin}/admin/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    setPending(false);
    // 등록되지 않은 이메일도 같은 안내를 보여 준다
    if (error && error.status !== 400 && error.status !== 422) {
      setError(error.status === 429 ? "메일을 너무 자주 요청했어요. 잠시 후 다시 시도해 주세요." : "메일을 보내지 못했어요. 잠시 후 다시 시도해 주세요.");
      return;
    }
    setStep("sent");
  }

  async function cancelCode() {
    await createOperatorClient().auth.signOut();
    setCode("");
    setError(null);
    setStep("password");
  }

  const alert = error ? (
    <p role="alert" className={styles.error}>
      {error}
    </p>
  ) : null;

  if (step === "sent") {
    return (
      <div className={styles.form}>
        <p className={styles.note}>
          {email.trim()}로 로그인 링크를 보냈어요. 메일의 <strong>Sign in</strong>을 이 브라우저에서 눌러 주세요.
        </p>
        <Button variant="ghost" onPress={() => setStep("password")}>
          돌아가기
        </Button>
      </div>
    );
  }

  if (step === "code") {
    return (
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          void verifyCode();
        }}
      >
        <p className={styles.note}>인증 앱(Google Authenticator 등)에 뜬 6자리 코드를 넣어 주세요.</p>
        <TextField
          label="인증 코드"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={code}
          onChange={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
          maxLength={6}
          isRequired
          size="lg"
          autoFocus
        />
        {alert}
        <Button type="submit" size="lg" isFullWidth isPending={pending} isDisabled={code.length !== 6}>
          확인
        </Button>
        <TextButton size="sm" variant="neutral" onPress={() => void cancelCode()}>
          다른 계정으로 로그인
        </TextButton>
      </form>
    );
  }

  if (step === "link") {
    return (
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          void sendLink();
        }}
      >
        <TextField label="이메일" type="email" autoComplete="email" inputMode="email" value={email} onChange={setEmail} isRequired size="lg" />
        {alert}
        <Button type="submit" size="lg" isFullWidth isPending={pending} isDisabled={!email.trim()}>
          로그인 링크 받기
        </Button>
        <TextButton size="sm" variant="neutral" onPress={() => setStep("password")}>
          비밀번호로 로그인
        </TextButton>
      </form>
    );
  }

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        void signIn();
      }}
    >
      <TextField label="이메일" type="email" autoComplete="username" inputMode="email" value={email} onChange={setEmail} isRequired size="lg" />
      <TextField label="비밀번호" type="password" autoComplete="current-password" value={password} onChange={setPassword} isRequired size="lg" />
      {alert}
      <Button type="submit" size="lg" isFullWidth isPending={pending} isDisabled={!email.trim() || !password}>
        로그인
      </Button>
      <TextButton size="sm" variant="neutral" onPress={() => setStep("link")}>
        메일로 로그인 링크 받기
      </TextButton>
    </form>
  );
}
