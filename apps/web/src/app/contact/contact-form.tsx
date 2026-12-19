"use client";

// 문의 폼. 답장이 필요할 때만 연락처를 남기게 한다(선택).
// 보던 화면은 ?page=로 받고, 없으면 바로 전에 보던 덕킵 화면(같은 사이트에서 왔을 때)을 쓴다.
// "사이트가 이상해요"를 고르면 기기·브라우저·화면 크기를 함께 보낸다(재현용, 보내기 전에 화면에 보여 준다).
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Button, Select, TextArea, TextField, toast } from "@otbon/react";
import { PhotoField } from "@/components/form/photo-field";
import { usePhotoUploads } from "@/components/form/use-photo-uploads";
import { FormStatus } from "@/components/form/form-status";
import { useFormAction } from "@/components/form/use-form-action";
import formStyles from "@/components/form/form.module.css";
import { sendInquiry } from "./actions";
import { deviceSummary } from "@/lib/device-summary";
import styles from "./page.module.css";

const KIND_OPTIONS = [
  { value: "fix", label: "정보가 틀렸어요 (가격·기간·링크 등)" },
  { value: "bug", label: "사이트가 이상해요 (오류·안 눌림·화면 깨짐)" },
  { value: "remove", label: "내려 주세요 (권리 침해·불쾌한 글·내 사진)" },
  { value: "suggest", label: "소개해 주면 좋을 것 같아요" },
  { value: "other", label: "기타" },
];

const noSubscribe = () => () => {};

/** 바로 전에 보던 덕킵 화면(같은 사이트에서 왔을 때만) */
function referrerPath(): string | null {
  try {
    const r = new URL(document.referrer);
    if (r.origin !== window.location.origin || r.pathname.startsWith("/contact")) return null;
    return (r.pathname + r.search).slice(0, 200);
  } catch {
    return null;
  }
}

export function ContactForm({ pagePath: givenPath, kind: initialKind, ownerId }: { pagePath: string | null; kind: string; ownerId: string | null }) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(sendInquiry);
  const [kind, setKind] = useState(initialKind);
  const pagePath = useSyncExternalStore(noSubscribe, () => givenPath ?? referrerPath(), () => givenPath);
  const device = useSyncExternalStore(noSubscribe, deviceSummary, () => "");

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

      <Select label="어떤 문의인가요" name="kind" options={KIND_OPTIONS} value={kind} onChange={(v) => setKind(v ?? "other")} />
      {pagePath ? <p className={formStyles.help}>보고 있던 화면: {pagePath}</p> : null}
      {kind === "bug" && device ? (
        <>
          <input type="hidden" name="device" value={device} />
          <p className={formStyles.help}>함께 보내는 기기 정보: {device}</p>
        </>
      ) : null}
      {kind === "bug" ? ownerId ? <Screenshots ownerId={ownerId} /> : <p className={formStyles.help}>로그인하면 화면 사진(스크린샷)도 붙일 수 있어요. <Link href="/login?next=/contact%3Fkind%3Dbug">로그인</Link></p> : null}
      <TextArea
        label="내용"
        name="message"
        minRows={5}
        maxLength={2000}
        placeholder={
          kind === "bug"
            ? "무엇을 눌렀을 때 어떻게 됐는지 적어 주세요. 예: 일정 저장을 누르면 아무 반응이 없어요"
            : kind === "remove"
              ? "어느 글·사진을 왜 내려야 하는지 적어 주세요. 주소가 있으면 함께 적어 주세요"
              : "어느 게시물의 무엇이 틀렸는지, 바라는 점 등을 적어 주세요"
        }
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

/** 오류 문의 사진(스크린샷) 3장까지. 로그인한 회원만 내 폴더에 올린다 */
function Screenshots({ ownerId }: { ownerId: string }) {
  const photos = usePhotoUploads({ bucket: "media", ownerId, folder: (id) => `members/${id}`, max: 3 });
  return (
    <>
      <input type="hidden" name="image_paths" value={JSON.stringify(photos.paths)} />
      <PhotoField
        label="화면 사진 (선택, 3장까지)"
        items={photos.photos}
        onSelect={async (files) => {
          try {
            await photos.upload(files);
          } catch (e) {
            toast.show({ message: (e as Error).message, icon: "error" });
          }
        }}
        onRemove={photos.remove}
        onMove={photos.move}
        maxCount={3}
        coverBadge={false}
      />
    </>
  );
}
