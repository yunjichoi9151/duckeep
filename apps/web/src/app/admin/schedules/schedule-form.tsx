"use client";

// 일정 올리기·고치기. 하루짜리는 끝날을 비운다. 장소가 없는 일정(발매·온라인 예약 판매)도 된다.
// 같은 기간에 같은 장소·같은 최애 일정이 있으면 저장 전에 알려 준다.
import { useState } from "react";
import { Button, Checkbox, DatePicker, Select, TextArea, TextButton, TextField, TimePicker } from "@otbon/react";
import { SCHEDULE_KIND_LABEL, SCHEDULE_KINDS, scheduleKindGroup, type ScheduleKind } from "@duckeep/shared";
import { saveSchedule, type ScheduleActionState } from "@/app/admin/actions";
import { CardsField } from "@/components/admin/cards-field";
import { PerksField } from "@/components/admin/perks-field";
import { TagInput } from "@/components/admin/tag-input";
import { parsePerks } from "@/lib/perks";
import { FormStatus } from "@/components/form/form-status";
import { useFormAction } from "@/components/form/use-form-action";
import type { AdminSchedule, getScheduleFormOptions } from "@/lib/admin-data";
import formStyles from "@/components/form/form.module.css";

type Options = Awaited<ReturnType<typeof getScheduleFormOptions>>;

const KIND_OPTIONS = SCHEDULE_KINDS.map((k) => ({ value: k, label: SCHEDULE_KIND_LABEL[k] }));

export function ScheduleForm({ schedule, options }: { schedule?: AdminSchedule; options: Options }) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(saveSchedule);
  const dup = (state as ScheduleActionState | null)?.duplicates;
  const [startsOn, setStartsOn] = useState<string | null>(schedule?.starts_on ?? null);
  const [endsOn, setEndsOn] = useState<string | null>(schedule?.ends_on ?? null);
  const [startsAt, setStartsAt] = useState<string | null>(schedule?.starts_at?.slice(0, 5) ?? null);
  const [kind, setKind] = useState<string>(schedule?.kind ? scheduleKindGroup(schedule.kind as ScheduleKind) : "event");
  const online = kind === "release" || kind === "preorder";

  const placeOptions = options.places.map((p) => ({ value: String(p.id), label: p.country === "KR" ? p.name : `${p.name} (${p.country})` }));
  const postOptions = options.posts.map((p) => ({ value: String(p.id), label: p.title }));

  return (
    <form className={formStyles.form} onSubmit={onSubmit} onInput={onInput} noValidate>
      {schedule ? <input type="hidden" name="id" value={schedule.id} /> : null}
      <div className={formStyles.split}>
        <Select label="종류" name="kind" options={KIND_OPTIONS} value={kind} onChange={(v) => v && setKind(v)} />
        <Select
          label="공개"
          name="status"
          options={[
            { value: "published", label: "공개" },
            { value: "hidden", label: "숨김" },
          ]}
          defaultValue={schedule?.status === "hidden" ? "hidden" : "published"}
        />
      </div>
      <TextField
        label="일정 이름"
        name="title"
        defaultValue={schedule?.title ?? ""}
        placeholder="우사기 생일카페 @홍대"
        maxLength={100}
        isInvalid={!!err("title")}
        errorMessage={err("title")}
      />
      <CardsField name="image_paths" defaultPaths={schedule?.image_paths ?? []} />
      <div className={formStyles.split}>
        <DatePicker label="시작일" name="starts_on" value={startsOn} onChange={setStartsOn} isInvalid={!!err("starts_on")} errorMessage={err("starts_on")} />
        <DatePicker
          label="끝날"
          name="ends_on"
          value={endsOn}
          onChange={setEndsOn}
          minValue={startsOn ?? undefined}
          description="하루짜리는 비워 두세요"
          isInvalid={!!err("ends_on")}
          errorMessage={err("ends_on")}
        />
      </div>
      <div className={formStyles.rowEnd}>
        <TimePicker
          label="시작 시각 (현지 시각, 선택)"
          name="starts_at"
          value={startsAt}
          onChange={setStartsAt}
          minuteStep={10}
          description={online ? "발매·예약 오픈 시각" : "입장 시작 시각이 중요할 때만"}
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

      <div className={formStyles.box}>
        <span className={formStyles.label}>최애 태그</span>
        <TagInput name="tags" allTags={options.tagNames} defaultTags={schedule?.tags ?? []} />
        <p className={formStyles.help}>작품·캐릭터를 달아요(예: 치이카와, 우사기). 새로 친 태그는 태그 화면의 &lsquo;정리 필요&rsquo;로 들어가요.</p>
      </div>

      <div className={formStyles.rowEnd}>
        <Select
          label="장소"
          name="place_id"
          options={placeOptions}
          defaultValue={schedule?.place_id ? String(schedule.place_id) : null}
          allowEmpty
          placeholder={online ? "장소 없음 (온라인)" : "장소 고르기"}
          description="해외 장소도 고를 수 있어요. 목록에 없으면 장소를 먼저 등록하세요"
          className={formStyles.grow}
        />
        <TextButton href="/admin/places/new" size="sm">
          새 장소
        </TextButton>
      </div>

      <TextField
        label={online ? "구매처 주소" : "구매처 주소 (선택)"}
        name="buy_url"
        type="url"
        inputMode="url"
        defaultValue={schedule?.buy_url ?? ""}
        placeholder="https://…"
        description="쿠팡이면 파트너스 링크로 넣어 주세요. 쿠팡 링크가 있으면 일정 화면에 파트너스 문구가 붙어요"
        isInvalid={!!err("buy_url")}
        errorMessage={err("buy_url")}
      />
      <TextField
        label="공식 공지 주소 (선택)"
        name="source_url"
        type="url"
        inputMode="url"
        defaultValue={schedule?.source_url ?? ""}
        placeholder="https://…"
        isInvalid={!!err("source_url")}
        errorMessage={err("source_url")}
      />
      <PerksField name="perks" defaultPerks={parsePerks(schedule?.perks)} />
      <TextField
        label="특전 참고 (선택)"
        name="perk_note"
        defaultValue={schedule?.perk_note ?? ""}
        placeholder="중복 수령 불가, 소진 시 종료"
        maxLength={200}
        isInvalid={!!err("perk_note")}
        errorMessage={err("perk_note")}
      />
      <TextArea
        label="메모 (선택)"
        name="note"
        defaultValue={schedule?.note ?? ""}
        placeholder="예약제, 네이버 예약 / 입장 마감 30분 전"
        maxLength={300}
        isInvalid={!!err("note")}
        errorMessage={err("note")}
      />
      {/* 회원이 장소 목록에 없는 곳으로 올렸을 때: 받은 장소 글·지도 링크를 보고 장소를 만들어 위에서 골라 주세요 */}
      {schedule && !schedule.place_id && (schedule.place_text || schedule.place_url) ? (
        <div className={formStyles.box}>
          <span className={formStyles.label}>회원이 알려 준 장소</span>
          {schedule.place_text ? <p className={formStyles.help}>{schedule.place_text}</p> : null}
          {schedule.place_url ? (
            <TextButton href={schedule.place_url} isExternal size="sm">
              지도 링크 열기
            </TextButton>
          ) : null}
          <TextButton href="/admin/places/new" size="sm" variant="neutral">
            장소 만들기
          </TextButton>
        </div>
      ) : null}
      <Select
        label="소개한 게시물 (선택)"
        name="post_id"
        options={postOptions}
        defaultValue={schedule?.post_id ? String(schedule.post_id) : null}
        allowEmpty
        description="일정에 이미지가 없으면 게시물의 이미지를 대신 보여 줘요"
      />

      {dup?.length ? (
        <div className={formStyles.box} role="alert">
          <span className={formStyles.label}>비슷한 일정</span>
          <ul className={formStyles.help}>
            {dup.map((d) => (
              <li key={d.id}>
                <TextButton href={`/admin/schedules/${d.id}`} size="sm">
                  {d.title}
                </TextButton>{" "}
                {d.period}
              </li>
            ))}
          </ul>
          <Checkbox name="confirm_duplicate">다른 일정이 맞아요. 그래도 저장할게요</Checkbox>
        </div>
      ) : null}

      <FormStatus state={state} />
      <Button type="submit" size="lg" isFullWidth isPending={pending}>
        {schedule ? "저장" : "일정 올리기"}
      </Button>
    </form>
  );
}
