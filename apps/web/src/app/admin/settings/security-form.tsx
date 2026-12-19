"use client";

// 로그인 보안: 비밀번호 정하기 + 인증 앱(TOTP, Google Authenticator 등) 등록·해제.
// 인증 앱을 등록하면 다음 로그인부터 비밀번호(또는 메일 링크) 뒤에 6자리 코드를 넣어야 관리자 화면이 열린다.
// 비밀번호·코드는 이 브라우저에서 Supabase Auth로 바로 보내고, 덕킵 서버는 받지 않는다.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, TextField, toast } from "@otbon/react";
import { createOperatorClient } from "@/lib/supabase/client";
import formStyles from "@/components/form/form.module.css";
import styles from "./security-form.module.css";

type Factor = { id: string; createdAt: string };

export function SecurityForm() {
  return (
    <div className={styles.wrap}>
      <PasswordBox />
      <TotpBox />
    </div>
  );
}

function PasswordBox() {
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tooShort = pw.length > 0 && pw.length < 10;
  const mismatch = again.length > 0 && again !== pw;

  async function save() {
    setPending(true);
    setError(null);
    const { error } = await createOperatorClient().auth.updateUser({ password: pw });
    setPending(false);
    if (error) {
      setError(
        error.code === "weak_password"
          ? "더 길거나 섞인 비밀번호를 써 주세요."
          : error.code === "same_password"
            ? "지금 비밀번호와 같아요."
            : error.code === "reauthentication_needed"
              ? "보안을 위해 다시 로그인한 뒤 바꿔 주세요."
              : "비밀번호를 바꾸지 못했어요. 잠시 후 다시 해 주세요.",
      );
      return;
    }
    setPw("");
    setAgain("");
    toast.show({ message: "비밀번호를 정했어요", icon: "success" });
  }

  return (
    <form
      className={formStyles.box}
      aria-label="비밀번호"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <span className={formStyles.label}>비밀번호</span>
      <div className={formStyles.split}>
        <TextField
          label="새 비밀번호"
          type="password"
          autoComplete="new-password"
          value={pw}
          onChange={setPw}
          placeholder="10자 이상"
          isInvalid={tooShort}
          errorMessage={tooShort ? "10자 이상으로 써 주세요" : undefined}
        />
        <TextField
          label="한 번 더"
          type="password"
          autoComplete="new-password"
          value={again}
          onChange={setAgain}
          isInvalid={mismatch}
          errorMessage={mismatch ? "위와 같게 써 주세요" : undefined}
        />
      </div>
      {error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}
      <div className={formStyles.row}>
        <Button type="submit" size="sm" variant="secondary" isPending={pending} isDisabled={pw.length < 10 || pw !== again}>
          비밀번호 저장
        </Button>
      </div>
    </form>
  );
}

function TotpBox() {
  const router = useRouter();
  const [factor, setFactor] = useState<Factor | null | undefined>(undefined);
  const [enroll, setEnroll] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchFactor = async (): Promise<Factor | null> => {
    const { data } = await createOperatorClient().auth.mfa.listFactors();
    const f = data?.totp.find((x) => x.status === "verified");
    return f ? { id: f.id, createdAt: f.created_at } : null;
  };
  const load = async () => setFactor(await fetchFactor());
  useEffect(() => {
    let alive = true;
    fetchFactor().then((f) => {
      if (alive) setFactor(f);
    });
    return () => {
      alive = false;
    };
  }, []);

  async function start() {
    setPending(true);
    setError(null);
    const supabase = createOperatorClient();
    // 지난번에 끝내지 않은 등록(확인 안 된 인증 앱)이 남아 있으면 지운다
    const { data: all } = await supabase.auth.mfa.listFactors();
    for (const f of all?.all ?? []) if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Duckeep 관리자 ${Date.now()}`, issuer: "Duckeep" });
    setPending(false);
    if (error || !data) {
      setError("인증 앱 등록을 시작하지 못했어요. 잠시 후 다시 해 주세요.");
      return;
    }
    setEnroll({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }

  async function confirm() {
    if (!enroll) return;
    setPending(true);
    setError(null);
    const { error } = await createOperatorClient().auth.mfa.challengeAndVerify({ factorId: enroll.id, code: code.trim() });
    setPending(false);
    if (error) {
      setError("코드가 맞지 않아요. 인증 앱의 지금 코드를 넣어 주세요.");
      setCode("");
      return;
    }
    setEnroll(null);
    setCode("");
    toast.show({ message: "인증 앱을 등록했어요. 다음 로그인부터 코드를 물어봐요", icon: "success" });
    await load();
    router.refresh();
  }

  async function cancel() {
    if (enroll) await createOperatorClient().auth.mfa.unenroll({ factorId: enroll.id });
    setEnroll(null);
    setCode("");
    setError(null);
  }

  async function remove() {
    if (!factor) return;
    setPending(true);
    const { error } = await createOperatorClient().auth.mfa.unenroll({ factorId: factor.id });
    setPending(false);
    if (error) {
      setError("해제하지 못했어요. 다시 로그인한 뒤 해 주세요.");
      return;
    }
    toast.show({ message: "인증 앱 등록을 해제했어요", icon: "success" });
    await load();
    router.refresh();
  }

  return (
    <div className={formStyles.box}>
      <span className={formStyles.label}>인증 앱 (2단계 인증)</span>
      {factor === undefined ? (
        <span className={styles.meta}>확인하는 중…</span>
      ) : factor ? (
        <div className={styles.status}>
          <span className={styles.on}>등록됨</span>
          <span className={styles.meta}>{new Date(factor.createdAt).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" })}에 등록 · 로그인할 때 6자리 코드를 물어봐요</span>
          <Button size="sm" variant="ghost" onPress={() => void remove()} isPending={pending}>
            해제하기
          </Button>
        </div>
      ) : enroll ? (
        <form
          className={styles.enroll}
          onSubmit={(e) => {
            e.preventDefault();
            void confirm();
          }}
        >
          <ol className={styles.steps}>
            <li>휴대폰의 인증 앱(Google Authenticator 등)에서 + 를 눌러 아래 QR을 찍어요.</li>
            <li>앱에 생긴 Duckeep의 6자리 코드를 넣어요.</li>
          </ol>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={enroll.qr} alt="인증 앱 등록용 QR" width={176} height={176} className={styles.qr} />
          <p className={styles.meta}>
            QR을 찍을 수 없으면 앱에서 &lsquo;설정 키 입력&rsquo;을 고르고 이 키를 넣어요: <code className={styles.secret}>{enroll.secret}</code>
          </p>
          <TextField
            label="인증 코드"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
            maxLength={6}
          />
          <div className={formStyles.row}>
            <Button type="submit" size="sm" isPending={pending} isDisabled={code.length !== 6}>
              등록 마치기
            </Button>
            <Button size="sm" variant="ghost" onPress={() => void cancel()}>
              취소
            </Button>
          </div>
        </form>
      ) : (
        <div className={styles.status}>
          <span className={styles.meta}>등록하면 로그인할 때 비밀번호 다음에 인증 앱의 6자리 코드를 넣어요.</span>
          <Button size="sm" onPress={() => void start()} isPending={pending}>
            인증 앱 등록
          </Button>
        </div>
      )}
      {error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
