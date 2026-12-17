"use client";

// 스레드 아이디 인증(선택).
//   1) 내 스레드 아이디를 넣고 "코드 받기" → 일회용 코드(DK-XXXXXX)가 생긴다
//   2) 그 스레드 계정으로 덕킵 스레드 계정에 코드를 DM 보낸다
//   3) 운영자가 DM을 확인하고 붙인다 → 내가 올린 일정·자랑에 "@아이디 ✓"와 스레드 프로필 링크가 붙는다. 언제든 뗄 수 있다.
import { useState } from "react";
import { Badge, Button, TextButton, TextField, toast } from "@otbon/react";
import { CopyIcon, ExternalIcon } from "@/components/icons";
import { FormStatus } from "@/components/form/form-status";
import { useFormAction } from "@/components/form/use-form-action";
import { threadsProfileUrl } from "@/lib/threads";
import { cancelThreadsClaim, removeThreadsHandle, requestThreadsCode } from "./actions";
import formStyles from "@/components/form/form.module.css";
import styles from "./threads-verify.module.css";

type Claim = { handle: string; code: string; rejected: boolean } | null;

export function ThreadsVerify({ verified, claim, official }: { verified: string | null; claim: Claim; official: string | null }) {
  if (verified) return <Verified handle={verified} />;
  if (claim && !claim.rejected) return <Pending claim={claim} official={official} />;
  return (
    <div className={styles.wrap}>
      {claim?.rejected ? (
        <p className={styles.rejected} role="status">
          @{claim.handle} 인증이 확인되지 않았어요. DM으로 코드를 보냈는지 확인하고 다시 요청해 주세요.
        </p>
      ) : (
        <p className={styles.help}>인증하면 내가 올린 일정·자랑에 &lsquo;@아이디 ✓&rsquo;와 스레드 프로필 링크가 붙어요.</p>
      )}
      <RequestForm defaultHandle={claim?.handle ?? ""} />
    </div>
  );
}

function RequestForm({ defaultHandle }: { defaultHandle: string }) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(requestThreadsCode);
  return (
    <form className={formStyles.form} onSubmit={onSubmit} onInput={onInput} noValidate>
      <div className={formStyles.rowTop}>
        <TextField
          label="내 스레드 아이디"
          isLabelHidden
          name="handle"
          defaultValue={defaultHandle}
          placeholder="@아이디"
          autoComplete="off"
          isInvalid={!!err("handle")}
          errorMessage={err("handle")}
          className={formStyles.grow}
        />
        <Button type="submit" variant="secondary" isPending={pending}>
          코드 받기
        </Button>
      </div>
      <FormStatus state={state?.ok ? null : state} />
    </form>
  );
}

function Pending({ claim, official }: { claim: NonNullable<Claim>; official: string | null }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className={styles.wrap}>
      <ol className={styles.steps}>
        <li>
          <span className={styles.stepTitle}>코드를 복사해요</span>
          <span className={styles.codeRow}>
            <code className={styles.code}>{claim.code}</code>
            <Button
              variant="secondary"
              size="sm"
              iconStart={<CopyIcon />}
              onPress={async () => {
                try {
                  await navigator.clipboard.writeText(claim.code);
                  toast.show({ message: "코드를 복사했어요", icon: "success" });
                } catch {
                  toast.show({ message: "복사하지 못했어요. 코드를 직접 적어 주세요" });
                }
              }}
            >
              복사
            </Button>
          </span>
        </li>
        <li>
          <span className={styles.stepTitle}>
            <b>@{claim.handle}</b> 계정으로 덕킵 스레드{official ? <> (@{official})</> : null}에 DM을 보내요
          </span>
          {official ? (
            <span>
              <TextButton href={threadsProfileUrl(official)} isExternal size="sm" iconEnd={<ExternalIcon />}>
                덕킵 스레드 열기
              </TextButton>
            </span>
          ) : null}
        </li>
        <li>
          <span className={styles.stepTitle}>운영자가 DM을 확인하면 인증이 붙어요</span>
          <span className={styles.help}>보통 하루 안에 확인해요. 코드는 이 요청에만 쓰여요.</span>
        </li>
      </ol>
      <div className={styles.footer}>
        <Badge tone="warning">확인 기다리는 중</Badge>
        <Button
          variant="ghost"
          size="sm"
          isPending={busy}
          onPress={async () => {
            setBusy(true);
            try {
              await cancelThreadsClaim();
            } finally {
              setBusy(false);
            }
          }}
        >
          요청 취소
        </Button>
      </div>
    </div>
  );
}

function Verified({ handle }: { handle: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className={styles.verified}>
      <Badge tone="success">인증됨</Badge>
      <TextButton href={threadsProfileUrl(handle)} isExternal size="sm" iconEnd={<ExternalIcon />}>
        @{handle}
      </TextButton>
      <span className={styles.spacer} />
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
  );
}
