"use client";

// 지역·주제별 저장 목록 하나. 구글맵 "저장됨 > 목록 > 공유"와 네이버지도 "저장 > 폴더 > 공유"에서 받은 링크를 넣는다.
import { useEffect, useState, useRef } from "react";
import { Button, Dialog, TextField, toast } from "@otbon/react";
import type { Tables } from "@duckeep/shared";
import { deleteMapList, saveMapList } from "@/app/admin/actions";
import { FormStatus } from "@/components/form/form-status";
import { useFormAction } from "@/components/form/use-form-action";
import formStyles from "@/components/form/form.module.css";

type Props = { list?: Tables<"map_lists"> & { placeCount: number }; onCreated?: () => void };

export function MapListForm({ list, onCreated }: Props) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(saveMapList);
  const [confirming, setConfirming] = useState(false);

  // 같은 저장 결과로는 한 번만(숨겨 둔 화면을 다시 보여 줄 때 effect가 다시 돌아도)
  const doneFor = useRef<typeof state>(null);
  useEffect(() => {
    if (!state?.ok || list || doneFor.current === state) return;
    doneFor.current = state;
    onCreated?.();
  }, [state, list, onCreated]);

  return (
    <form className={formStyles.box} onSubmit={onSubmit} onInput={onInput} noValidate aria-label={list ? `${list.name} 목록` : "새 목록"}>
      {list ? <input type="hidden" name="id" value={list.id} /> : null}
      <div className={formStyles.split}>
        <TextField
          label="목록 이름"
          name="name"
          defaultValue={list?.name ?? ""}
          placeholder="예: ○○ 팝업"
          maxLength={30}
          isInvalid={!!err("name")}
          errorMessage={err("name")}
        />
        <TextField label="순서" name="sort_order" inputMode="numeric" defaultValue={String(list?.sort_order ?? 0)} />
      </div>
      <TextField
        label="구글맵 목록 공유 링크"
        name="google_url"
        type="text"
        inputMode="url"
        defaultValue={list?.google_url ?? ""}
        placeholder="https://maps.app.goo.gl/…"
        isInvalid={!!err("google_url")}
        errorMessage={err("google_url")}
      />
      <TextField
        label="네이버지도 폴더 공유 링크"
        name="naver_url"
        type="text"
        inputMode="url"
        defaultValue={list?.naver_url ?? ""}
        placeholder="https://naver.me/…"
        isInvalid={!!err("naver_url")}
        errorMessage={err("naver_url")}
      />
      {list ? <p className={formStyles.help}>이 목록에 넣은 장소 {list.placeCount}곳</p> : null}
      <FormStatus state={state} />
      <div className={formStyles.row}>
        <Button type="submit" size="sm" variant={list ? "secondary" : "primary"} isPending={pending}>
          {list ? "저장" : "목록 추가"}
        </Button>
        {list ? (
          <Button size="sm" variant="ghost" onPress={() => setConfirming(true)}>
            삭제하기
          </Button>
        ) : null}
      </div>
      {list ? (
        <Dialog
          isOpen={confirming}
          onOpenChange={setConfirming}
          variant="danger"
          title="목록을 삭제할까요?"
          description="목록만 지워져요. 들어 있던 장소는 ‘목록 없음’이 돼요."
          confirmLabel="삭제하기"
          cancelLabel="취소"
          onConfirm={async () => {
            try {
              await deleteMapList(list.id);
              toast.show({ message: "목록을 삭제했어요", icon: "success" });
            } catch {
              toast.show({ message: "삭제하지 못했어요", icon: "error" });
            }
          }}
        />
      ) : null}
    </form>
  );
}

/** 새 목록 폼. 저장하면 빈 폼으로 다시 그린다 */
export function NewMapListForm() {
  const [key, setKey] = useState(0);
  return <MapListForm key={key} onCreated={() => setKey((k) => k + 1)} />;
}
