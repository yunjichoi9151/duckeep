"use client";

// AI 크레딧: Anthropic Console 화면 위쪽의 잔액(US$)을 적어 두면, 그 뒤 AI 호출 비용을 빼서 남은 금액을 추정한다.
import { Button, TextField } from "@otbon/react";
import { saveAiCredit } from "@/app/admin/actions";
import { FormStatus } from "@/components/form/form-status";
import { useFormAction } from "@/components/form/use-form-action";
import formStyles from "@/components/form/form.module.css";

export function AiCreditForm({ credit }: { credit: number | null }) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(saveAiCredit);
  return (
    <form className={formStyles.box} onSubmit={onSubmit} onInput={onInput} noValidate aria-label="AI 크레딧">
      <div className={formStyles.split}>
        <TextField
          label="지금 Console 잔액 (US$)"
          name="credit"
          inputMode="decimal"
          defaultValue={credit != null ? credit.toFixed(2) : ""}
          placeholder="예: 10.00"
          isInvalid={!!err("credit")}
          errorMessage={err("credit")}
        />
      </div>
      <FormStatus state={state} />
      <div className={formStyles.row}>
        <Button type="submit" size="sm" variant="secondary" isPending={pending}>
          저장
        </Button>
      </div>
    </form>
  );
}
