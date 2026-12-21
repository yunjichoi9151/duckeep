// 새 배포가 나간 뒤, 옛 화면에서 누른 저장·불러오기는 서버가 알아보지 못한다(UnrecognizedActionError).
// 오류 화면으로 넘기지 않고(쓴 내용이 사라진다) 새로고침하라고 알린다. 모든 서버 동작 호출이 이걸 쓴다.
export const STALE_ACTION = /Failed to find Server Action|was not found on the server|UnrecognizedAction/i;

export const STALE_ACTION_MESSAGE = "사이트가 새 버전으로 바뀌었어요. 쓴 내용을 복사해 두고 새로고침한 뒤 다시 해 주세요";

export function isStaleAction(e: unknown) {
  return e instanceof Error ? STALE_ACTION.test(`${e.name} ${e.message}`) : STALE_ACTION.test(String(e));
}

/** 서버 동작이 실패했을 때 보여 줄 말: 새 배포 때문이면 새로고침 안내, 아니면 fallback */
export function actionErrorMessage(e: unknown, fallback: string) {
  return isStaleAction(e) ? STALE_ACTION_MESSAGE : fallback;
}
