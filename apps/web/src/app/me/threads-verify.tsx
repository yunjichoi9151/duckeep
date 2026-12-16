"use client";

// 스레드 아이디 인증(선택). 인증하면 내가 올린 일정·자랑에 "@아이디 ✓" 배지와 스레드 프로필 링크가 붙는다.
// 순서: 아이디 넣기 → 코드 받기 → 스레드 소개글에 코드 넣기 → 확인 요청 → 운영자 확인 → 인증
import { useState } from "react";
import { Badge, Button, TextButton, TextField, toast } from "@otbon/react";
import { FormStatus } from "@/components/form/form-status";
import { useFormAction } from "@/components/form/use-form-action";
import { ExternalIcon } from "@/components/icons";
import { threadsProfileUrl } from "@/lib/threads";
import { cancelThreadsClaim, removeThreadsHandle, requestThreadsCheck, startThreadsClaim } from "./actions";
import formStyles from "@/components/form/form.module.css";
import styles from "./page.module.css";

type Claim = { handle: string; code: string; requested: boolean; rejected: boolean } | null;

export function ThreadsVerify({ verified, claim }: { verified: string | null; claim: Claim }) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(startThreadsClaim);
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<void>, done: string) {
    setBusy(true);
    try {
      await fn();
      toast.show({ message: done, icon: "success" });
    } catch {
      toast.show({ message: "처리하지 못했어요. 잠시 후 다시 시도해 주세요", icon: "error" });
    } finally {
      setBusy(false);
    }
  }

  if (verified) {
    return (
      <div className={styles.threads}>
        <p className={styles.row}>
          <Badge tone="success">인증됨</Badge>
          <TextButton href={threadsProfileUrl(verified)} isExternal size="sm" iconEnd={<ExternalIcon />}>
            @{verified}
          </TextButton>
        </p>
        <p className={styles.help}>내가 올린 일정·자랑에 스레드 아이디와 프로필 링크가 보여요. 소개글의 코드는 이제 지워도 돼요.</p>
        <div>
          <Button variant="ghost" size="sm" isPending={busy} onPress={() => run(removeThreadsHandle, "스레드 아이디를 뗐어요")}>
            인증 해제
          </Button>
        </div>
      </div>
    );
  }

  if (claim) {
    return (
      <div className={styles.threads}>
        {claim.requested ? (
          <p className={styles.row}>
            <Badge tone="info">확인 중</Badge>
            <span className={styles.help}>운영자가 @{claim.handle} 프로필에서 코드를 확인하고 있어요. 확인이 끝날 때까지 소개글의 코드를 지우지 말아 주세요.</span>
          </p>
        ) : claim.rejected ? (
          <p className={styles.warn} role="alert">
            소개글에서 코드를 찾지 못했어요. 코드가 소개글에 그대로 있는지(공개 프로필인지) 확인하고 다시 요청해 주세요.
          </p>
        ) : null}
        <ol className={styles.steps}>
          <li>
            스레드 앱 → 프로필 편집 → 소개에 이 코드를 넣어 주세요: <strong className={styles.code}>{claim.code}</strong>
          </li>
          <li>
            <TextButton href={threadsProfileUrl(claim.handle)} isExternal size="sm" iconEnd={<ExternalIcon />}>
              @{claim.handle}
            </TextButton>{" "}
            프로필이 공개 상태인지 확인해 주세요.
          </li>
          <li>아래 &lsquo;확인 요청&rsquo;을 누르면 운영자가 확인해요. 보통 하루 안에 끝나요.</li>
        </ol>
        <div className={styles.row}>
          {claim.requested ? null : (
            <Button size="sm" isPending={busy} onPress={() => run(requestThreadsCheck, "확인을 요청했어요")}>
              확인 요청
            </Button>
          )}
          <Button variant="ghost" size="sm" isDisabled={busy} onPress={() => run(cancelThreadsClaim, "인증을 그만뒀어요")}>
            그만두기
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form className={formStyles.form} onSubmit={onSubmit} onInput={onInput} noValidate>
      <p className={styles.help}>
        스레드 아이디를 인증하면 내가 올린 일정·자랑에 &lsquo;@아이디 ✓&rsquo;와 스레드 프로필 링크가 붙어요. 선택이에요.
      </p>
      <div className={formStyles.rowEnd}>
        <TextField
          label="스레드 아이디"
          name="handle"
          placeholder="@아이디"
          autoComplete="off"
          maxLength={60}
          isInvalid={!!err("handle")}
          errorMessage={err("handle")}
          className={formStyles.grow}
        />
        <Button type="submit" variant="secondary" isPending={pending}>
          코드 받기
        </Button>
      </div>
      <FormStatus state={state} />
    </form>
  );
}
