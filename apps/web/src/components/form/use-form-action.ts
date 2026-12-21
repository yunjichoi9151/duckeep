"use client";

// 서버 동작을 폼에 연결한다. form action으로 바로 넘기면 React가 저장 뒤 입력칸을 비우는데,
// 실패했을 때 쓴 내용이 사라지지 않도록 onSubmit에서 직접 넘긴다.
// 오류가 난 칸을 고치기 시작하면 그 칸의 오류 문구는 바로 지운다(다시 보내기 전까지 빨간 채로 두지 않는다).
import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { startNavProgress } from "@/components/nav-progress";
import type { ActionState } from "@/lib/admin-form-types";

export function useFormAction(action: (prev: ActionState, fd: FormData) => Promise<ActionState>) {
  const [state, dispatch, pending] = useActionState(action, null);
  const router = useRouter();
  // 저장이 끝나고 옮겨 갈 곳을 받으면 맨 위 초록 막대를 켜고 옮긴다(뒤로 가기로 폼에 돌아오지 않게 replace)
  useEffect(() => {
    if (!state?.ok || !state.to) return;
    startNavProgress();
    router.replace(state.to);
  }, [state, router]);
  // 마지막 결과(state) 이후에 고친 칸 이름
  const [edited, setEdited] = useState<{ state: ActionState; names: Set<string> }>({ state: null, names: new Set() });
  const names = edited.state === state ? edited.names : new Set<string>();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
  const onInput = (e: FormEvent<HTMLFormElement>) => {
    const name = (e.target as HTMLInputElement).name;
    if (name && state?.errors?.[name] && !names.has(name)) setEdited({ state, names: new Set(names).add(name) });
  };
  const err = (name: string) => (names.has(name) ? undefined : state?.errors?.[name]);
  return { state, pending, onSubmit, onInput, err };
}
