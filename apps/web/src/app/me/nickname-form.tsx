"use client";

import { Button, TextField } from "@otbon/react";
import { FormStatus } from "@/components/form/form-status";
import { useFormAction } from "@/components/form/use-form-action";
import { updateNickname } from "./actions";
import formStyles from "@/components/form/form.module.css";

export function NicknameForm({ nickname }: { nickname: string }) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(updateNickname);
  return (
    <form className={formStyles.form} onSubmit={onSubmit} onInput={onInput} noValidate>
      <div className={formStyles.rowEnd}>
        <TextField
          label="활동명"
          name="nickname"
          defaultValue={nickname}
          maxLength={20}
          autoComplete="off"
          isInvalid={!!err("nickname")}
          errorMessage={err("nickname")}
          className={formStyles.grow}
        />
        <Button type="submit" variant="secondary" isPending={pending}>
          바꾸기
        </Button>
      </div>
      <FormStatus state={state} />
    </form>
  );
}
