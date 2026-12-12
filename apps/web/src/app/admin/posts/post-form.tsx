"use client";

// 게시물 만들기·고치기 폼. 시리즈를 고르면 다음 회차 번호를 채워 준다.
import { useState } from "react";
import { Button, Select, TextArea, TextField } from "@otbon/react";
import type { Tables } from "@duckeep/shared";
import { createPost, updatePost } from "@/app/admin/actions";
import { FormStatus } from "@/components/form/form-status";
import { CardsField } from "@/components/admin/cards-field";
import { ImageField } from "@/components/admin/image-field";
import { TagInput } from "@/components/admin/tag-input";
import { useFormAction } from "@/components/form/use-form-action";
import formStyles from "@/components/form/form.module.css";

type Props = {
  series: Tables<"series">[];
  nextNumbers: Record<number, number>;
  allTags: string[];
  post?: Tables<"posts"> & { tags: string[] };
};

export function PostForm({ series, nextNumbers, allTags, post }: Props) {
  const isEdit = !!post;
  const { state, pending, onSubmit, onInput, err } = useFormAction(isEdit ? updatePost : createPost);

  const firstSeries = series.find((s) => s.is_active) ?? series[0];
  const [seriesId, setSeriesId] = useState<string>(String(post?.series_id ?? firstSeries?.id ?? ""));
  const current = series.find((s) => String(s.id) === seriesId);
  const [number, setNumber] = useState<string>(
    post?.number != null ? String(post.number) : String(nextNumbers[Number(seriesId)] ?? 1),
  );

  const onSeriesChange = (value: string | null) => {
    setSeriesId(value ?? "");
    if (!isEdit && value) setNumber(String(nextNumbers[Number(value)] ?? 1));
  };

  return (
    <form className={formStyles.form} onSubmit={onSubmit} onInput={onInput} noValidate>
      {post ? <input type="hidden" name="id" value={post.id} /> : null}

      <div className={formStyles.split}>
        <Select
          label="시리즈"
          name="series_id"
          options={series.map((s) => ({ value: String(s.id), label: s.is_active ? s.name : `${s.name} (안 씀)` }))}
          value={seriesId}
          onChange={onSeriesChange}
          isInvalid={!!err("series_id")}
          errorMessage={err("series_id")}
        />
        {current?.number_format ? (
          // 번호는 화면에 보이지 않고 주소(/시리즈/번호)에만 쓴다. 새 게시물은 다음 번호를 자동으로 단다
          <input type="hidden" name="number" value={number} />
        ) : (
          <TextField
            label="짧은 이름"
            name="slug"
            defaultValue={post?.slug ?? ""}
            placeholder="osaka-popup"
            description={current ? `주소 /${current.slug}/짧은이름` : undefined}
            maxLength={60}
            isInvalid={!!err("slug")}
            errorMessage={err("slug")}
          />
        )}
      </div>

      <TextField
        label="제목"
        name="title"
        defaultValue={post?.title ?? ""}
        maxLength={80}
        isInvalid={!!err("title")}
        errorMessage={err("title")}
      />

      <TextArea
        label="요약"
        name="summary"
        defaultValue={post?.summary ?? ""}
        maxLength={500}
        minRows={2}
        description="한두 줄. 공유 미리보기 설명으로도 쓰여요"
      />

      <ImageField
        label="대표 사진"
        name="cover_path"
        folder="posts"
        defaultPath={post?.cover_path ?? null}
        thumbName="cover_thumb_path"
        defaultThumbPath={post?.cover_thumb_path ?? null}
        description="목록과 공유 미리보기에 쓰여요. 비워 두면 카드뉴스 첫 장을 써요."
      />

      <CardsField name="card_paths" defaultPaths={post?.card_paths ?? []} />

      <TextField
        label="원본 게시물 주소"
        name="source_url"
        type="url"
        inputMode="url"
        defaultValue={post?.source_url ?? ""}
        placeholder="https://www.threads.com/@계정/post/…"
        description="SNS에 올린 뒤 넣어도 돼요"
        isInvalid={!!err("source_url")}
        errorMessage={err("source_url")}
      />

      <TagInput name="tags" allTags={allTags} defaultTags={post?.tags ?? []} />

      <FormStatus state={state} />
      <Button type="submit" size="lg" isFullWidth isPending={pending}>
        {isEdit ? "저장" : "초안 만들기"}
      </Button>
    </form>
  );
}
