"use client";

// 태그 하나: 이름·종류·속한 작품·다른 표기를 고치고, 표기만 다른 같은 태그는 합친다.
import { useEffect, useState, useRef } from "react";
import { Button, Dialog, Select, TextButton, TextField, toast } from "@otbon/react";
import { TAG_KIND_LABEL, type TagKind } from "@duckeep/shared";
import { deleteTag, mergeTag, saveTag } from "@/app/admin/actions";
import { FormStatus } from "@/components/form/form-status";
import { useFormAction } from "@/components/form/use-form-action";
import type { AdminTag } from "@/lib/admin-data";
import formStyles from "@/components/form/form.module.css";

type Option = { id: number; name: string };
type Props = { tag?: AdminTag; works: Option[]; allTags: Option[]; onCreated?: () => void };

const KIND_OPTIONS = (["work", "character", "brand", "other"] as TagKind[]).map((k) => ({ value: k, label: k === "other" ? "기타 (정리 필요)" : TAG_KIND_LABEL[k] }));

export function TagForm({ tag, works, allTags, onCreated }: Props) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(saveTag);
  const [kind, setKind] = useState<TagKind>(tag?.kind ?? "work");
  const [dialog, setDialog] = useState<"merge" | "delete" | null>(null);
  const [mergeInto, setMergeInto] = useState<string | null>(null);

  // 같은 저장 결과로는 한 번만(숨겨 둔 화면을 다시 보여 줄 때 effect가 다시 돌아도)
  const doneFor = useRef<typeof state>(null);
  useEffect(() => {
    if (!state?.ok || tag || doneFor.current === state) return;
    doneFor.current = state;
    onCreated?.();
  }, [state, tag, onCreated]);

  const workOptions = works.filter((w) => w.id !== tag?.id).map((w) => ({ value: String(w.id), label: w.name }));
  const mergeOptions = allTags.filter((t) => t.id !== tag?.id).map((t) => ({ value: String(t.id), label: t.name }));

  return (
    <form className={formStyles.box} onSubmit={onSubmit} onInput={onInput} noValidate aria-label={tag ? `#${tag.name} 태그` : "새 태그"}>
      {tag ? <input type="hidden" name="id" value={tag.id} /> : null}
      <div className={formStyles.split}>
        <TextField label="이름" name="name" defaultValue={tag?.name ?? ""} placeholder="예: ○○" maxLength={30} isInvalid={!!err("name")} errorMessage={err("name")} />
        <Select
          label="종류"
          name="kind"
          options={KIND_OPTIONS}
          value={kind}
          onChange={(v) => setKind((v as TagKind) ?? "other")}
          isInvalid={!!err("kind")}
          errorMessage={err("kind")}
        />
      </div>
      {kind === "character" ? (
        <Select
          label="속한 작품"
          name="work_id"
          options={workOptions}
          defaultValue={tag?.work_id ? String(tag.work_id) : null}
          allowEmpty
          placeholder={workOptions.length ? "작품 고르기" : "먼저 작품 태그를 만들어 주세요"}
          isInvalid={!!err("work_id")}
          errorMessage={err("work_id")}
        />
      ) : null}
      <TextField
        label="다른 표기"
        name="aliases"
        defaultValue={tag?.aliases.join(", ") ?? ""}
        placeholder="쉼표로 나눠요. 예: ○○, ○○"
      />
      <FormStatus state={state} />
      <div className={formStyles.row}>
        <Button type="submit" size="sm" variant={tag ? "secondary" : "primary"} isPending={pending}>
          {tag ? "저장" : "태그 추가"}
        </Button>
        {tag ? (
          <>
            <Button size="sm" variant="ghost" onPress={() => setDialog("merge")}>
              합치기
            </Button>
            <Button size="sm" variant="ghost" onPress={() => setDialog("delete")}>
              삭제하기
            </Button>
            <TextButton href={`/tag/${encodeURIComponent(tag.name)}`} size="sm" variant="neutral">
              태그 페이지
            </TextButton>
          </>
        ) : null}
      </div>
      {tag ? (
        <>
          <Dialog
            isOpen={dialog === "merge"}
            onOpenChange={(open) => setDialog(open ? "merge" : null)}
            title={`#${tag.name}을(를) 합칠까요?`}
            description="게시물과 캐릭터 연결을 고른 태그로 옮기고, 이 이름은 그 태그의 다른 표기로 남겨요. 이 태그는 지워져요."
            confirmLabel="합치기"
            cancelLabel="취소"
            onConfirm={async () => {
              if (!mergeInto) {
                toast.show({ message: "합칠 태그를 골라 주세요", icon: "error" });
                return;
              }
              try {
                await mergeTag(tag.id, Number(mergeInto));
                toast.show({ message: "태그를 합쳤어요", icon: "success" });
              } catch {
                toast.show({ message: "합치지 못했어요", icon: "error" });
              }
            }}
          >
            <Select label="합칠 태그" options={mergeOptions} value={mergeInto} onChange={setMergeInto} />
          </Dialog>
          <Dialog
            isOpen={dialog === "delete"}
            onOpenChange={(open) => setDialog(open ? "delete" : null)}
            variant="danger"
            title={`#${tag.name} 태그를 삭제할까요?`}
            description={tag.postCount ? `게시물 ${tag.postCount}개에서도 이 태그가 떨어져요.` : "쓰는 게시물이 없는 태그예요."}
            confirmLabel="삭제하기"
            cancelLabel="취소"
            onConfirm={async () => {
              try {
                await deleteTag(tag.id);
                toast.show({ message: "태그를 삭제했어요", icon: "success" });
              } catch {
                toast.show({ message: "삭제하지 못했어요", icon: "error" });
              }
            }}
          />
        </>
      ) : null}
    </form>
  );
}

/** 새 태그 폼. 저장하면 빈 폼으로 다시 그린다 */
export function NewTagForm({ works, allTags }: { works: Option[]; allTags: Option[] }) {
  const [key, setKey] = useState(0);
  return <TagForm key={key} works={works} allTags={allTags} onCreated={() => setKey((k) => k + 1)} />;
}
