"use client";

// 회원이 일정을 올리거나 고치는 폼. 운영자 폼보다 단순하다: 이미 있는 작품 태그만 고르고, 출처 주소는 꼭 넣는다.
// 묶음 카드: ① 무슨 일정 ② 언제 ③ 사진(선택) ④ 어디서 ⑤ 확인할 수 있는 곳 ⑥ 특전·메모(선택)
// 하루짜리 일정은 종료일이 시작일과 같다(시작일을 고르면 종료일이 따라 채워진다).
// 구매처 링크는 넣을 수 있지만 내 수익이 되는 제휴 링크는 받지 않는다.
import Link from "next/link";
import { useState } from "react";
import { Button, Checkbox, DatePicker, FileUpload, Select, TextArea, TextButton, TextField, TimePicker, toast } from "@otbon/react";
import { SCHEDULE_KIND_LABEL, SCHEDULE_KINDS, scheduleKindGroup, type ScheduleKind } from "@duckeep/shared";
import { saveMemberSchedule, type MemberScheduleState } from "@/app/schedule/actions";
import { FormStatus } from "@/components/form/form-status";
import { useFormAction } from "@/components/form/use-form-action";
import { WorkTagSelect } from "@/components/form/work-tag-select";
import { FormNotice, FormSection } from "@/components/form/form-section";
import { usePhotoUploads } from "@/components/form/use-photo-uploads";
import formStyles from "@/components/form/form.module.css";
import { PerksField } from "@/components/admin/perks-field";
import { parsePerks } from "@/lib/perks";

const KIND_OPTIONS = SCHEDULE_KINDS.map((k) => ({ value: k, label: SCHEDULE_KIND_LABEL[k] }));

export type MemberScheduleValues = {
  id: number;
  kind: string;
  title: string;
  starts_on: string;
  ends_on: string | null;
  starts_at: string | null;
  place_id: number | null;
  place_text: string | null;
  place_url: string | null;
  source_url: string | null;
  buy_url: string | null;
  note: string;
  perks: unknown;
  perk_note: string;
  status: string;
  tags: string[];
  /** 이미 올린 사진(경로·주소) */
  photos?: { path: string; url: string }[];
};

type Props = {
  schedule?: MemberScheduleValues;
  places: { id: number; name: string; country: string }[];
  fandomTags: { name: string; kind: string; work: string | null; aliases?: string[] }[];
  /** 새 일정일 때 미리 골라 둘 태그 */
  initialTags?: string[];
  /** 지금 로그인한 회원 id(사진 폴더) */
  ownerId: string;
};

export function MemberScheduleForm({ schedule, places, fandomTags, initialTags, ownerId }: Props) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(
    saveMemberSchedule as (prev: MemberScheduleState, fd: FormData) => Promise<MemberScheduleState>,
  );
  const dup = (state as MemberScheduleState)?.duplicates;
  const [startsOn, setStartsOn] = useState<string | null>(schedule?.starts_on ?? null);
  const [endsOn, setEndsOn] = useState<string | null>(schedule ? (schedule.ends_on ?? schedule.starts_on) : null);
  const [startsAt, setStartsAt] = useState<string | null>(schedule?.starts_at?.slice(0, 5) ?? null);
  const [kind, setKind] = useState<string>(schedule?.kind ? scheduleKindGroup(schedule.kind as ScheduleKind) : "event");
  const [placeId, setPlaceId] = useState<string | null>(schedule?.place_id ? String(schedule.place_id) : null);
  const [tags, setTags] = useState<Set<string>>(new Set(schedule?.tags ?? initialTags ?? []));
  const photos = usePhotoUploads({ bucket: "media", ownerId, folder: (id) => `members/${id}`, max: 10, initial: schedule?.photos });
  const online = kind === "release" || kind === "preorder";

  const placeOptions = places.map((p) => ({ value: String(p.id), label: p.country === "KR" ? p.name : `${p.name} (${p.country})` }));
  // 시작일을 고르면 종료일이 비었거나 더 앞일 때 같은 날로 맞춘다(하루짜리는 그대로 두면 된다)
  const pickStart = (v: string | null) => {
    setStartsOn(v);
    if (v && (!endsOn || endsOn < v)) setEndsOn(v);
  };

  // 고칠 때 선택 칸에 이미 값이 있으면 "더 알려 주기"를 펼쳐 둔다
  const hasExtra = !!(schedule && (schedule.starts_at || schedule.buy_url || schedule.place_url || schedule.note || schedule.perk_note || parsePerks(schedule.perks).length || schedule.status !== "published"));
  return (
    <form
      className={formStyles.sections}
      onSubmit={(e) => {
        if (photos.uploading) {
          e.preventDefault();
          toast.show({ message: "사진이 다 올라갈 때까지 기다려 주세요", icon: "error" });
          return;
        }
        onSubmit(e);
      }}
      onInput={onInput}
      noValidate
    >
      {schedule ? <input type="hidden" name="id" value={schedule.id} /> : null}
      <input type="hidden" name="tags" value={JSON.stringify([...tags])} />
      <input type="hidden" name="image_paths" value={JSON.stringify(photos.paths)} />

      <FormSection step={1} title="무슨 일정인가요" required>
        <TextField
          label="일정 이름"
          name="title"
          defaultValue={schedule?.title ?? ""}
          placeholder="예: ○○ 생일카페, △△ 팝업스토어"
          maxLength={100}
          isInvalid={!!err("title")}
          errorMessage={err("title")}
        />
        <div className={formStyles.field}>
          <span className={formStyles.fieldLabel}>작품</span>
          <WorkTagSelect label="작품" tags={fandomTags} selected={tags} onChange={setTags} error={err("tags")} />
        </div>
        <Select label="종류" name="kind" options={KIND_OPTIONS} value={kind} onChange={(v) => v && setKind(v)} />
      </FormSection>

      <FormSection step={2} title={online ? "언제, 어디서 사나요" : "언제, 어디서 하나요"} required>
        <div className={formStyles.split}>
          <DatePicker label="시작일" name="starts_on" value={startsOn} onChange={pickStart} isInvalid={!!err("starts_on")} errorMessage={err("starts_on")} />
          <DatePicker
            label="종료일"
            name="ends_on"
            value={endsOn}
            onChange={setEndsOn}
            minValue={startsOn ?? undefined}
            isInvalid={!!err("ends_on")}
            errorMessage={err("ends_on")}
          />
        </div>
        {online ? (
          <TextField
            label="구매처 주소"
            name="buy_url"
            type="url"
            inputMode="url"
            defaultValue={schedule?.buy_url ?? ""}
            placeholder="https://… 판매·예약 페이지"
            description="제휴(수수료) 링크·줄인 주소는 넣을 수 없어요"
            isInvalid={!!err("buy_url")}
            errorMessage={err("buy_url")}
          />
        ) : (
          <>
            <Select label="장소" name="place_id" options={placeOptions} value={placeId} onChange={setPlaceId} allowEmpty placeholder="목록에서 고르기" />
            {placeId ? null : (
              <TextField
                label="장소 (목록에 없을 때)"
                name="place_text"
                defaultValue={schedule?.place_text ?? ""}
                placeholder="예: ○○카페 홍대점"
                maxLength={100}
                isInvalid={!!err("place_text")}
                errorMessage={err("place_text")}
              />
            )}
          </>
        )}
      </FormSection>

      <FormSection step={3} title="사진과 출처" required>
        <FileUpload
          label="포스터·공식 이미지 (선택)"
          variant="image"
          items={photos.photos}
          onSelect={(files) => photos.upload(files).catch((e: Error) => toast.show({ message: e.message, icon: "error" }))}
          onRemove={photos.remove}
          accept={["image/*"]}
          maxCount={10}
          isDisabled={pending}
          className={formStyles.photosBadge}
        />
        <TextField
          label="출처 주소"
          name="source_url"
          type="url"
          inputMode="url"
          defaultValue={schedule?.source_url ?? ""}
          placeholder="https://… 공식 공지나 주최 계정 글"
          description="다른 덕후가 확인할 수 있게 꼭 넣어 주세요"
          isInvalid={!!err("source_url")}
          errorMessage={err("source_url")}
        />
      </FormSection>

      {/* 선택 칸은 접어 둔다(닫혀 있어도 칸은 그대로 함께 저장된다) */}
      <details className={formStyles.more} open={hasExtra}>
        <summary>
          <span className={formStyles.moreTitle}>더 알려 주기</span>
          <span className={formStyles.moreHint}>시작 시각 · {online ? "" : "지도 링크 · 구매처 · "}특전 · 메모</span>
        </summary>
        <div className={formStyles.moreBody}>
          <div className={formStyles.rowEnd}>
            <TimePicker
              label="시작 시각"
              name="starts_at"
              value={startsAt}
              onChange={setStartsAt}
              minuteStep={10}
              description="티켓 오픈·선착순처럼 시각이 중요할 때. 해외 일정은 현지 시각으로"
              isInvalid={!!err("starts_at")}
              errorMessage={err("starts_at")}
              className={formStyles.grow}
            />
            {startsAt ? (
              <Button variant="ghost" size="sm" onPress={() => setStartsAt(null)}>
                시각 지우기
              </Button>
            ) : null}
          </div>
          {placeId || online ? null : (
            <TextField
              label="지도 링크"
              name="place_url"
              type="url"
              inputMode="url"
              defaultValue={schedule?.place_url ?? ""}
              placeholder="https://naver.me/…"
              description="네이버지도·구글 지도의 ‘공유 → 링크 복사’ 주소. 확인하고 지도에도 올려요"
              isInvalid={!!err("place_url")}
              errorMessage={err("place_url")}
            />
          )}
          {online ? null : (
            <TextField
              label="구매처 주소"
              name="buy_url"
              type="url"
              inputMode="url"
              defaultValue={schedule?.buy_url ?? ""}
              placeholder="https://… 판매·예약 페이지"
              description="제휴(수수료) 링크·줄인 주소는 넣을 수 없어요"
              isInvalid={!!err("buy_url")}
              errorMessage={err("buy_url")}
            />
          )}
          <PerksField name="perks" defaultPerks={parsePerks(schedule?.perks)} />
          <TextField
            label="특전 참고"
            name="perk_note"
            defaultValue={schedule?.perk_note ?? ""}
            placeholder="예: 1인 1회, 소진 시 종료"
            maxLength={200}
            isInvalid={!!err("perk_note")}
            errorMessage={err("perk_note")}
          />
          <TextArea
            label="메모"
            name="note"
            defaultValue={schedule?.note ?? ""}
            placeholder="예: 예약 필수, 입장 마감 30분 전"
            maxLength={300}
            isInvalid={!!err("note")}
            errorMessage={err("note")}
          />
          <Select
            label="공개"
            name="status"
            options={[
              { value: "published", label: "바로 공개" },
              { value: "hidden", label: "나만 보기 (임시 저장)" },
            ]}
            defaultValue={schedule && schedule.status !== "published" ? "hidden" : "published"}
          />
        </div>
      </details>

      {dup?.length ? (
        <div className={formStyles.dupBox} role="alert">
          <span className={formStyles.fieldLabel}>비슷한 일정이 있어요</span>
          <ul className={formStyles.help}>
            {dup.map((d) => (
              <li key={d.id}>
                <TextButton href={`/schedule/${d.id}`} size="sm">
                  {d.title}
                </TextButton>{" "}
                {d.period}
              </li>
            ))}
          </ul>
          <Checkbox name="confirm_duplicate">다른 일정이 맞아요. 그래도 올릴게요</Checkbox>
        </div>
      ) : null}

      <FormNotice>
        양도·거래 글은 올릴 수 없어요. 신고가 쌓이면 바로 가려져요. <Link href="/terms">이용약관</Link>
      </FormNotice>
      <FormStatus state={state} />
      <Button type="submit" size="lg" isFullWidth isPending={pending}>
        {schedule ? "저장" : "일정 올리기"}
      </Button>
    </form>
  );
}
