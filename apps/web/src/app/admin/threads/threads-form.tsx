"use client";

import { useState } from "react";
import { Button, Dialog, TextField, toast } from "@otbon/react";
import { FormStatus } from "@/components/form/form-status";
import { useFormAction } from "@/components/form/use-form-action";
import { clearThreadsHandle, setThreadsHandle } from "./actions";
import formStyles from "@/components/form/form.module.css";

export function ThreadsHandleForm() {
  const { state, pending, onSubmit, onInput, err } = useFormAction(setThreadsHandle);
  return (
    <form className={formStyles.form} onSubmit={onSubmit} onInput={onInput} noValidate>
      <div className={formStyles.split}>
        <TextField label="활동명" name="nickname" autoComplete="off" isInvalid={!!err("nickname")} errorMessage={err("nickname")} />
        <TextField
          label="스레드 아이디"
          name="handle"
          placeholder="@아이디 또는 프로필 주소"
          autoComplete="off"
          isInvalid={!!err("handle")}
          errorMessage={err("handle")}
        />
      </div>
      <FormStatus state={state} />
      <div>
        <Button type="submit" isPending={pending}>
          인증 붙이기
        </Button>
      </div>
    </form>
  );
}

export function ClearThreadsButton({ userId, nickname }: { userId: string; nickname: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" size="sm" onPress={() => setOpen(true)}>
        떼기
      </Button>
      <Dialog
        isOpen={open}
        onOpenChange={setOpen}
        variant="danger"
        title="스레드 인증을 뗄까요?"
        description={`${nickname} 님의 글에서 스레드 아이디와 ✓가 사라져요.`}
        confirmLabel="떼기"
        cancelLabel="취소"
        onConfirm={async () => {
          try {
            await clearThreadsHandle(userId);
            toast.show({ message: "뗐어요", icon: "success" });
          } catch (e) {
            toast.show({ message: "떼지 못했어요", icon: "error" });
            throw e;
          }
        }}
      />
    </>
  );
}
