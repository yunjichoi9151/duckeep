"use client";

import { Button, Checkbox, TextField } from "@otbon/react";
import { createProfile } from "@/app/me/actions";
import { FormStatus } from "@/components/form/form-status";
import { useFormAction } from "@/components/form/use-form-action";
import formStyles from "@/components/form/form.module.css";

export function WelcomeForm({ next }: { next: string }) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(createProfile);
  return (
    <form className={formStyles.form} onSubmit={onSubmit} onInput={onInput} noValidate>
      <input type="hidden" name="next" value={next} />
      <TextField
        label="활동명"
        name="nickname"
        maxLength={20}
        autoComplete="off"
        description="2~20자, 한글·영문·숫자와 . _ - (나중에 바꿀 수 있어요)"
        isInvalid={!!err("nickname")}
        errorMessage={err("nickname")}
      />
      {/* 두 확인란은 한 묶음이라 서로 붙여 둔다(폼 칸 사이 간격 lg 대신 xs) */}
      <div className={formStyles.checks}>
        <Checkbox name="age" isInvalid={!!err("age")}>
          만 14세 이상이에요
        </Checkbox>
        {err("age") ? <p className={formStyles.error}>{err("age")}</p> : null}
        <Checkbox name="terms" isInvalid={!!err("terms")}>
          <span>
            <a href="/terms" target="_blank">
              이용약관
            </a>
            과{" "}
            <a href="/privacy" target="_blank">
              개인정보 처리방침
            </a>
            에 동의해요
          </span>
        </Checkbox>
        {err("terms") ? <p className={formStyles.error}>{err("terms")}</p> : null}
      </div>
      <FormStatus state={state} />
      <Button type="submit" size="lg" isFullWidth isPending={pending}>
        시작하기
      </Button>
    </form>
  );
}
