"use client";

// 문의 폼. 답장이 필요할 때만 연락처를 남기게 한다(선택).
import { Button, Select, TextArea, TextField } from "@otbon/react";
import { FormStatus } from "@/components/form/form-status";
import { useFormAction } from "@/components/form/use-form-action";
import formStyles from "@/components/form/form.module.css";
import { sendInquiry } from "./actions";
import styles from "./page.module.css";

const KIND_OPTIONS = [
  { value: "fix", label: "정보가 틀렸어요 (가격·기간·링크 등)" },
  { value: "remove", label: "게시물·사진을 내려 주세요" },
  { value: "suggest", label: "소개해 주면 좋을 것 같아요" },
  { value: "other", label: "기타" },
];

export function ContactForm({ pagePath, kind }: { pagePath: string | null; kind: string }) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(sendInquiry);

  if (state?.ok) {
    return (
      <div className={styles.done} role="status">
        <p className={styles.doneTitle}>문의를 보냈어요</p>
        <p className={styles.doneText}>보내 주셔서 고마워요. 확인하고 고칠 게 있으면 바로 고칠게요.</p>
      </div>
    );
  }

  return (
    <form className={formStyles.form} onSubmit={onSubmit} onInput={onInput} noValidate>
      <input type="hidden" name="page_path" value={pagePath ?? ""} />
      {/* 자동 프로그램 막기용. 화면과 읽기 도구에서 숨긴다 */}
      <div className={styles.trap} aria-hidden="true">
        <label>
          웹사이트
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <Select label="어떤 문의인가요" name="kind" options={KIND_OPTIONS} defaultValue={kind} />
      {pagePath ? <p className={formStyles.help}>보고 있던 화면: {pagePath}</p> : null}
      <TextArea
        label="내용"
        name="message"
        minRows={5}
        maxLength={2000}
        placeholder="어느 게시물의 무엇이 틀렸는지, 바라는 점 등을 적어 주세요"
        isInvalid={!!err("message")}
        errorMessage={err("message")}
      />
      <TextField
        label="답장 받을 곳 (선택)"
        name="reply_to"
        maxLength={100}
        placeholder="이메일 또는 스레드·인스타 아이디"
        description="답이 필요할 때만 적어 주세요. 문의와 함께 1년 뒤 자동으로 지워져요."
        isInvalid={!!err("reply_to")}
        errorMessage={err("reply_to")}
      />
      <FormStatus state={state} />
      <Button type="submit" size="lg" isFullWidth isPending={pending}>
        보내기
      </Button>
    </form>
  );
}
