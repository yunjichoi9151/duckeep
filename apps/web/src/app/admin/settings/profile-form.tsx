"use client";

// 홈 프로필(이름·소개·사진·SNS 버튼)과 제휴 안내 문구
import { Button, TextArea, TextField } from "@otbon/react";
import type { Tables } from "@duckeep/shared";
import { saveProfile } from "@/app/admin/actions";
import { FormStatus } from "@/components/form/form-status";
import { ImageField } from "@/components/admin/image-field";
import { useFormAction } from "@/components/form/use-form-action";
import formStyles from "@/components/form/form.module.css";

const LINK_ROWS = 4;

export function ProfileForm({ profile }: { profile: Tables<"site_profile"> | null }) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(saveProfile);
  const links = (Array.isArray(profile?.links) ? profile.links : []) as { label?: string; url?: string }[];

  return (
    <form className={formStyles.form} onSubmit={onSubmit} onInput={onInput} noValidate>
      <ImageField label="프로필 사진" name="avatar_path" folder="profile" defaultPath={profile?.avatar_path ?? null} />
      <TextField label="이름" name="name" defaultValue={profile?.name ?? "Duckeep"} maxLength={60} isInvalid={!!err("name")} errorMessage={err("name")} />
      <TextArea label="소개" name="bio" defaultValue={profile?.bio ?? ""} maxLength={200} minRows={2} />

      <fieldset className={formStyles.box}>
        <legend className={formStyles.label}>SNS 버튼</legend>
        {Array.from({ length: LINK_ROWS }, (_, i) => (
          <div key={i} className={formStyles.split}>
            <TextField
              label={`버튼 ${i + 1} 이름`}
              name={`link_label_${i}`}
              defaultValue={links[i]?.label ?? ""}
              placeholder={i === 0 ? "스레드" : undefined}
              maxLength={20}
              isInvalid={!!err(`link_label_${i}`)}
              errorMessage={err(`link_label_${i}`)}
            />
            <TextField
              label={`버튼 ${i + 1} 주소`}
              name={`link_url_${i}`}
              type="url"
              inputMode="url"
              defaultValue={links[i]?.url ?? ""}
              placeholder="https://"
              isInvalid={!!err(`link_url_${i}`)}
              errorMessage={err(`link_url_${i}`)}
            />
          </div>
        ))}
        <p className={formStyles.help}>비워 둔 줄은 보이지 않아요.</p>
      </fieldset>

      <TextArea
        label="제휴 안내 문구"
        name="affiliate_notice"
        defaultValue={profile?.affiliate_notice ?? ""}
        maxLength={300}
        minRows={2}
        description="쿠팡이 아닌 제휴 링크(다른 쇼핑몰 등)가 있는 게시물 제목 아래에 보여요. 쿠팡 파트너스 링크가 있으면 쿠팡 문구가 따로 자동으로 붙어요"
      />

      <FormStatus state={state} />
      <Button type="submit" isPending={pending} isFullWidth size="lg">
        프로필 저장
      </Button>
    </form>
  );
}
