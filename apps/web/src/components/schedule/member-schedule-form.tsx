"use client";

// 회원이 일정을 올리거나 고치는 폼. 운영자 폼보다 단순하다: 이미 있는 최애 태그만 고르고, 출처 주소는 꼭 넣는다.
// 구매처 링크는 넣을 수 있지만 내 수익이 되는 제휴 링크는 받지 않는다.
import Link from "next/link";
import { useState } from "react";
import { Button, Checkbox, DatePicker, Select, Tag, TagGroup, TextArea, TextButton, TextField, TimePicker } from "@otbon/react";
import { SCHEDULE_KIND_LABEL, SCHEDULE_KINDS, scheduleKindGroup, type ScheduleKind } from "@duckeep/shared";
import { saveMemberSchedule, type MemberScheduleState } from "@/app/schedule/actions";
import { FormStatus } from "@/components/form/form-status";
import { useFormAction } from "@/components/form/use-form-action";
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
};

type Props = {
  schedule?: MemberScheduleValues;
  places: { id: number; name: string; country: string }[];
  fandomTags: { name: string; kind: string; work: string | null }[];
  /** 새 일정일 때 미리 골라 둘 태그 */
  initialTags?: string[];
};

export function MemberScheduleForm({ schedule, places, fandomTags, initialTags }: Props) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(
    saveMemberSchedule as (prev: MemberScheduleState, fd: FormData) => Promise<MemberScheduleState>,
  );
  const dup = (state as MemberScheduleState)?.duplicates;
  const [startsOn, setStartsOn] = useState<string | null>(schedule?.starts_on ?? null);
  const [endsOn, setEndsOn] = useState<string | null>(schedule?.ends_on ?? null);
  const [startsAt, setStartsAt] = useState<string | null>(schedule?.starts_at?.slice(0, 5) ?? null);
  const [kind, setKind] = useState<string>(schedule?.kind ? scheduleKindGroup(schedule.kind as ScheduleKind) : "event");
  const [placeId, setPlaceId] = useState<string | null>(schedule?.place_id ? String(schedule.place_id) : null);
  const [tags, setTags] = useState<Set<string>>(new Set(schedule?.tags ?? initialTags ?? []));
  const online = kind === "release" || kind === "preorder";

  const placeOptions = places.map((p) => ({ value: String(p.id), label: p.country === "KR" ? p.name : `${p.name} (${p.country})` }));

  return (
    <form className={formStyles.form} onSubmit={onSubmit} onInput={onInput} noValidate>
      {schedule ? <input type="hidden" name="id" value={schedule.id} /> : null}
      <input type="hidden" name="tags" value={JSON.stringify([...tags])} />
      <Select label="종류" name="kind" options={KIND_OPTIONS} value={kind} onChange={(v) => v && setKind(v)} />
      <TextField
        label="일정 이름"
        name="title"
        defaultValue={schedule?.title ?? ""}
        placeholder="우사기 생일카페 @홍대"
        maxLength={100}
        isInvalid={!!err("title")}
        errorMessage={err("title")}
      />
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
        <TagGroup
          label="작품·캐릭터 태그"
          selectionMode="multiple"
          selectedKeys={tags}
          onSelectionChange={(keys) => setTags(new Set([...keys].map(String)))}
        >
          {fandomTags.map((t) => (
            <Tag key={t.name} id={t.name}>
              {t.work ? `${t.name} (${t.work})` : t.name}
            </Tag>
          ))}
        </TagGroup>
        {err("tags") ? (
          <p className={formStyles.error} role="alert">
            {err("tags")}
          </p>
        ) : (
          <p className={formStyles.help}>찾는 작품이 없으면 문의하기로 알려 주세요. 운영자가 태그를 만들어 둘게요.</p>
        )}
      </div>

      <Select
        label="장소"
        name="place_id"
        options={placeOptions}
        value={placeId}
        onChange={setPlaceId}
        allowEmpty
        placeholder={online ? "장소 없음 (온라인)" : "목록에서 고르기"}
      />
      {placeId ? null : (
        <TextField
          label="장소 (목록에 없을 때)"
          name="place_text"
          defaultValue={schedule?.place_text ?? ""}
          placeholder="카페 이름, 동네 (예: OO카페 홍대점)"
          maxLength={100}
          description="정확한 주소 대신 가게 이름과 동네만 적어도 돼요"
          isInvalid={!!err("place_text")}
          errorMessage={err("place_text")}
        />
      )}
      {placeId || online ? null : (
        <TextField
          label="지도 링크 (선택)"
          name="place_url"
          type="url"
          inputMode="url"
          defaultValue={schedule?.place_url ?? ""}
          placeholder="https://naver.me/… 또는 구글 지도 공유 링크"
          description="지도 앱의 ‘공유 → 링크 복사’ 주소를 넣어 주면, 운영자가 확인해 지도에도 올려요"
          isInvalid={!!err("place_url")}
          errorMessage={err("place_url")}
        />
      )}

      <TextField
        label="출처 주소"
        name="source_url"
        type="url"
        inputMode="url"
        defaultValue={schedule?.source_url ?? ""}
        placeholder="https://… (공식 공지·주최 계정 글)"
        description="다른 덕후가 확인할 수 있도록 꼭 넣어 주세요"
        isInvalid={!!err("source_url")}
        errorMessage={err("source_url")}
      />
      <TextField
        label={online ? "구매처 주소" : "구매처 주소 (선택)"}
        name="buy_url"
        type="url"
        inputMode="url"
        defaultValue={schedule?.buy_url ?? ""}
        placeholder="https://… (판매·예약 페이지)"
        description="제휴(파트너스) 링크는 넣을 수 없어요"
        isInvalid={!!err("buy_url")}
        errorMessage={err("buy_url")}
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
        placeholder="예약제, 입장 마감 30분 전"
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

      {dup?.length ? (
        <div className={formStyles.box} role="alert">
          <span className={formStyles.label}>비슷한 일정이 있어요</span>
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

      <p className={formStyles.help}>
        양도·거래, 남의 사진, 개인정보, 내 수익이 되는 제휴 링크는 올릴 수 없어요. 신고가 쌓이면 바로 가려져요. <Link href="/terms">이용약관</Link>
      </p>
      <FormStatus state={state} />
      <Button type="submit" size="lg" isFullWidth isPending={pending}>
        {schedule ? "저장" : "일정 올리기"}
      </Button>
    </form>
  );
}
