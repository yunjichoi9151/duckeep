"use client";

// 시리즈 하나의 이름·사용 여부. 주소 줄임말(slug)은 이미 나간 링크가 깨지지 않도록 바꾸지 않는다.
import { Button, Switch, TextField } from "@otbon/react";
import type { Tables } from "@duckeep/shared";
import { saveSeries } from "@/app/admin/actions";
import { FormStatus } from "@/components/form/form-status";
import { useFormAction } from "@/components/form/use-form-action";
import formStyles from "@/components/form/form.module.css";

export function SeriesForm({ series }: { series: Tables<"series"> }) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(saveSeries);
  return (
    <form className={formStyles.box} onSubmit={onSubmit} onInput={onInput} noValidate aria-label={`${series.name} 시리즈`}>
      <input type="hidden" name="id" value={series.id} />
      <p className={formStyles.help}>주소 duckeep.com/{series.slug}/…</p>
      <div className={formStyles.split}>
        <TextField label="이름" name="name" defaultValue={series.name} maxLength={30} isInvalid={!!err("name")} errorMessage={err("name")} />
      </div>
      <Switch name="is_active" defaultSelected={series.is_active}>
        새 게시물에서 고를 수 있게
      </Switch>
      <FormStatus state={state} />
      <div className={formStyles.row}>
        <Button type="submit" size="sm" variant="secondary" isPending={pending}>
          저장
        </Button>
      </div>
    </form>
  );
}
