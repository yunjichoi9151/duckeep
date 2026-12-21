"use client";

// 서버 동작을 폼에 연결한다. form action으로 바로 넘기면 React가 저장 뒤 입력칸을 비우는데,
// 실패했을 때 쓴 내용이 사라지지 않도록 onSubmit에서 직접 넘긴다.
// 오류가 난 칸을 고치기 시작하면 그 칸의 오류 문구는 바로 지운다(다시 보내기 전까지 빨간 채로 두지 않는다).
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { startNavProgress } from "@/components/nav-progress";
import type { ActionState } from "@/lib/admin-form-types";

export function useFormAction(action: (prev: ActionState, fd: FormData) => Promise<ActionState>) {
  const [state, dispatch, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    try {
      return await action(prev, fd);
    } catch (e) {
      // 화면을 연 뒤 새 배포가 나가면 옛 화면의 저장 요청을 서버가 못 알아본다. 오류 화면으로 넘기지 않고(쓴 내용이 사라진다) 알려 준다
      if (e instanceof Error && /Failed to find Server Action|was not found on the server/i.test(e.message))
        return { ok: false, message: "사이트가 새 버전으로 바뀌었어요. 쓴 내용을 복사해 두고 새로고침한 뒤 다시 저장해 주세요" };
      throw e;
    }
  }, null);
  const router = useRouter();
  // 저장이 끝나고 옮겨 갈 곳을 받으면 맨 위 초록 막대를 켜고 옮긴다(뒤로 가기로 폼에 돌아오지 않게 replace).
  // 한 번 받은 결과로는 한 번만 옮긴다: Next는 다녀온 화면을 상태째 숨겨 두었다가 다시 보여 주는데(그때 effect가 다시 돈다),
  // 이걸 안 막으면 다시 '수정하기'로 들어왔을 때 지난 저장 결과로 바로 튕겨 나간다
  const handled = useRef<ActionState>(null);
  useEffect(() => {
    if (!state?.ok || !state.to || handled.current === state) return;
    handled.current = state;
    startNavProgress();
    router.replace(state.to);
  }, [state, router]);
  // 저장이 막히면 첫 번째로 잘못된 칸으로 스크롤하고 커서를 둔다(폼 아래 "확인해 주세요"만 보고 어디가 문제인지 찾지 않게)
  const formRef = useRef<HTMLFormElement | null>(null);
  const scrolledFor = useRef<ActionState>(null);
  useEffect(() => {
    if (!state || state.ok || !state.errors || !Object.keys(state.errors).length || scrolledFor.current === state) return;
    scrolledFor.current = state;
    // 오류 표시가 그려진 다음에 찾는다
    window.setTimeout(() => {
      const form = formRef.current;
      if (!form) return;
      const names = Object.keys(state.errors!);
      const el =
        form.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]') ??
        names.map((n) => form.querySelector<HTMLElement>(`[name="${n}"]`)).find(Boolean) ??
        null;
      if (!el) return;
      el.closest("details")?.setAttribute("open", "");
      el.scrollIntoView({ block: "center" });
      const field = el.matches("input, textarea") ? el : el.querySelector<HTMLElement>('input:not([type=hidden]), textarea, [role="spinbutton"], button');
      field?.focus({ preventScroll: true });
    }, 0);
  }, [state]);
  // 마지막 결과(state) 이후에 고친 칸 이름
  const [edited, setEdited] = useState<{ state: ActionState; names: Set<string> }>({ state: null, names: new Set() });
  const names = edited.state === state ? edited.names : new Set<string>();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    formRef.current = e.currentTarget;
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
  const markEdited = (name: string | undefined) => {
    if (!name || !state?.errors?.[name]) return;
    setEdited((prev) => (prev.state === state && prev.names.has(name) ? prev : { state, names: new Set(prev.state === state ? prev.names : []).add(name) }));
  };
  const onInput = (e: FormEvent<HTMLFormElement>) => markEdited((e.target as HTMLInputElement).name);
  // 체크박스·고르기 칸은 브라우저 input 이벤트가 폼까지 오지 않는다(react-aria가 상태로 바꾼다).
  // 오류가 있을 때만 눌림·키 입력을 듣고, 누른 자리의 칸 이름으로 오류 문구를 지운다
  const markRef = useRef(markEdited);
  useEffect(() => {
    markRef.current = markEdited;
  });
  const hasErrors = !!state && !state.ok && !!state.errors && Object.keys(state.errors).length > 0;
  useEffect(() => {
    const form = formRef.current;
    if (!hasErrors || !form) return;
    const onPick = (e: Event) => {
      const t = e.target as HTMLElement | null;
      const box = t?.closest("label, [data-field-name]") ?? t;
      const input = box?.matches?.("input[name]") ? (box as HTMLInputElement) : box?.querySelector<HTMLInputElement>("input[name], select[name]");
      markRef.current(input?.name ?? box?.getAttribute?.("data-field-name") ?? undefined);
    };
    form.addEventListener("click", onPick);
    form.addEventListener("keyup", onPick);
    return () => {
      form.removeEventListener("click", onPick);
      form.removeEventListener("keyup", onPick);
    };
  }, [hasErrors, state]);
  const err = (name: string) => (names.has(name) ? undefined : state?.errors?.[name]);
  return { state, pending, onSubmit, onInput, err };
}
