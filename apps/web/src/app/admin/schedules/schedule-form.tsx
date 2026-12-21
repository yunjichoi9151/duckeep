"use client";

// 일정 올리기·고치기. 하루짜리는 끝날을 비운다. 장소가 없는 일정(발매·온라인 예약 판매)도 된다.
// 같은 기간에 같은 장소·같은 최애 일정이 있으면 저장 전에 알려 준다.
import { useEffect, useRef, useState } from "react";
import { Button, Checkbox, DatePicker, SegmentedControl, Select, TextArea, TextButton, TextField } from "@otbon/react";
import { ANIME_FORMAT_LABEL, SCHEDULE_KIND_LABEL, SCHEDULE_KINDS, scheduleKindGroup, type ScheduleKind } from "@duckeep/shared";
import { saveSchedule, type ScheduleActionState } from "@/app/admin/actions";
import { CardsField } from "@/components/admin/cards-field";
import { PerksField } from "@/components/admin/perks-field";
import { TagInput } from "@/components/admin/tag-input";
import { parsePerks } from "@/lib/perks";
import { FormStatus } from "@/components/form/form-status";
import { useFormAction } from "@/components/form/use-form-action";
import type { AdminSchedule, getScheduleFormOptions } from "@/lib/admin-data";
import formStyles from "@/components/form/form.module.css";
import { TimeSelect } from "@/components/form/time-select";
import { MonthPick } from "@/components/schedule/month-pick";
import type { PasteDraft } from "@/lib/threads-paste";

type Options = Awaited<ReturnType<typeof getScheduleFormOptions>>;

const KIND_OPTIONS = SCHEDULE_KINDS.map((k) => ({ value: k, label: SCHEDULE_KIND_LABEL[k] }));

/** 새 일정 칸을 미리 채울 값(스레드 글 가져오기에서 넘긴다) */
export type ScheduleDraft = PasteDraft & { reporter: string };

export function ScheduleForm({
  schedule,
  options,
  draft,
  returnTo,
  onSaved,
}: {
  schedule?: AdminSchedule;
  options: Options;
  draft?: ScheduleDraft;
  /** 저장한 뒤 돌아갈 관리자 화면(없으면 저장한 일정 화면) */
  returnTo?: string;
  /** 새로 저장했을 때(화면을 옮기지 않고) 저장된 일정 번호를 받는다. 스레드 글 가져오기에서 다음 글을 열 때 쓴다 */
  onSaved?: (id: number) => void;
}) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(saveSchedule);
  // 같은 저장 결과로는 한 번만(숨겨 둔 화면을 다시 보여 줄 때 effect가 다시 돌아도)
  const savedFor = useRef<typeof state>(null);
  useEffect(() => {
    if (!state?.ok || !state.savedId || !onSaved || savedFor.current === state) return;
    savedFor.current = state;
    onSaved(state.savedId);
  }, [state, onSaved]);
  const dup = (state as ScheduleActionState | null)?.duplicates;
  const [startsOn, setStartsOn] = useState<string | null>(schedule?.starts_on ?? draft?.startsOn ?? null);
  const [endsOn, setEndsOn] = useState<string | null>(schedule?.ends_on ?? null);
  const [startsAt, setStartsAt] = useState<string | null>(schedule?.starts_at?.slice(0, 5) ?? null);
  const [kind, setKind] = useState<string>(schedule?.kind ? scheduleKindGroup(schedule.kind as ScheduleKind) : draft ? "release" : "event");
  const online = kind === "release" || kind === "preorder";
  // 애니: "애니"를 고른 뒤 극장판 / TV·OTT(저장되는 종류는 anime_movie · anime_tv)
  const [animeFormat, setAnimeFormat] = useState<"anime_movie" | "anime_tv">(schedule?.kind === "anime_tv" ? "anime_tv" : "anime_movie");
  const anime = kind === "anime_movie";
  const movie = anime && animeFormat === "anime_movie";
  const tv = anime && animeFormat === "anime_tv";
  // 판매 날짜가 아직 월까지만 정해졌으면 연·월만 고른다
  const [monthOnly, setMonthOnly] = useState(!!schedule?.month_only || !!draft?.month);
  const [month, setMonth] = useState<string | null>(
    schedule?.month_only ? (schedule.ends_on ? `${schedule.starts_on.slice(0, 4)}-00` : schedule.starts_on.slice(0, 7)) : (draft?.month ?? null),
  );
  // 날짜 미정은 모든 종류에서(판매·행사·애니·기타)
  const byMonth = monthOnly;

  const placeOptions = options.places.map((p) => ({ value: String(p.id), label: p.country === "KR" ? p.name : `${p.name} (${p.country})` }));
  const postOptions = options.posts.map((p) => ({ value: String(p.id), label: p.title }));

  return (
    <form className={formStyles.form} onSubmit={onSubmit} onInput={onInput} noValidate>
      {schedule ? <input type="hidden" name="id" value={schedule.id} /> : null}
      {returnTo ? <input type="hidden" name="return_to" value={returnTo} /> : null}
      <div className={formStyles.split}>
        <input type="hidden" name="kind" value={anime ? animeFormat : kind} />
        <Select label="종류" options={KIND_OPTIONS} value={kind} onChange={(v) => v && setKind(v)} />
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
      {anime ? (
        <SegmentedControl
          label="애니 종류"
          items={[
            { id: "anime_movie", label: ANIME_FORMAT_LABEL.anime_movie },
            { id: "anime_tv", label: ANIME_FORMAT_LABEL.anime_tv },
          ]}
          value={animeFormat}
          onChange={(v) => setAnimeFormat(v as "anime_movie" | "anime_tv")}
          size="sm"
          isFitContent
        />
      ) : null}
      <TextField
        label="일정 이름"
        name="title"
        defaultValue={schedule?.title ?? draft?.title ?? ""}
        placeholder="예: ○○ 생일카페"
        maxLength={100}
        isInvalid={!!err("title")}
        errorMessage={err("title")}
      />
      <CardsField name="image_paths" defaultPaths={schedule?.image_paths ?? []} />
      <Checkbox isSelected={monthOnly} onChange={setMonthOnly}>
        날짜 미정 (몇 월·몇 년인지만 알거나, 아직 몰라요)
      </Checkbox>
      {byMonth ? (
        <MonthPick value={month} onChange={setMonth} error={err("month")} allowUndated what={online ? "판매" : movie ? "개봉" : tv ? "방영" : ""} />
      ) : (
        <>
          <div className={formStyles.split}>
            <DatePicker label={online ? "판매 시작일" : movie ? "개봉일" : tv ? "첫 방송일" : "시작일"} name="starts_on" value={startsOn} onChange={setStartsOn} isInvalid={!!err("starts_on")} errorMessage={err("starts_on")} />
            <DatePicker
              label={online ? "판매 마감일 (선택)" : movie ? "상영 종료일 (선택)" : tv ? "종영일 (선택)" : "종료일"}
              name="ends_on"
              value={endsOn}
              onChange={setEndsOn}
              minValue={startsOn ?? undefined}
              isInvalid={!!err("ends_on")}
              errorMessage={err("ends_on")}
            />
          </div>
          {/* 극장판 개봉은 시각이 없다 */}
          {movie ? null : (
            <TimeSelect
              label={tv ? "첫 방송 시각 (선택)" : "시작 시각 (선택)"}
              name="starts_at"
              value={startsAt}
              onChange={setStartsAt}
              errorMessage={err("starts_at")}
            />
          )}
        </>
      )}

      <div className={formStyles.box}>
        <span className={formStyles.label}>작품·캐릭터 태그</span>
        <TagInput name="tags" allTags={options.tagNames} defaultTags={schedule?.tags ?? draft?.tags ?? []} />
      </div>

      <div className={formStyles.rowEnd}>
        <Select
          label="장소"
          name="place_id"
          options={placeOptions}
          defaultValue={schedule?.place_id ? String(schedule.place_id) : null}
          allowEmpty
          placeholder={online ? "장소 없음 (온라인)" : "장소 고르기"}
          className={formStyles.grow}
        />
        <TextButton href="/admin/places/new" size="sm">
          새 장소
        </TextButton>
      </div>

      <TextField
        label={online ? "구매처 주소" : "구매처 주소 (선택)"}
        name="buy_url"
        type="text"
        inputMode="url"
        defaultValue={schedule?.buy_url ?? ""}
        placeholder="https://…"
        isInvalid={!!err("buy_url")}
        errorMessage={err("buy_url")}
      />
      <TextField
        label="출처 링크 (선택)"
        name="source_url"
        type="text"
        inputMode="url"
        defaultValue={schedule?.source_url ?? draft?.sourceUrl ?? ""}
        placeholder="https://…"
        isInvalid={!!err("source_url")}
        errorMessage={err("source_url")}
      />
      {/* 사진을 찍거나 처음 올린 곳. 제보자와 사진 주인이 다르면 사진 주인을 적는다(사진 아래 "사진: …") */}
      <TextField
        label="사진 출처 (선택)"
        name="image_credit"
        defaultValue={schedule?.image_credit ?? draft?.imageCredit ?? ""}
        placeholder="예: ○○ 공식 트위터"
        maxLength={100}
        isInvalid={!!err("image_credit")}
        errorMessage={err("image_credit")}
      />
      {/* 제보받아 올린 일정이면 제보자 스레드 아이디. 그 아이디로 인증한 회원에게 깃털이 가고 상세에 이름이 걸린다 */}
      <TextField
        label="제보자 스레드 아이디 (선택)"
        name="reporter_handle"
        defaultValue={schedule?.reporterHandle ?? draft?.reporter ?? ""}
        placeholder="예: 아이디 또는 프로필 주소"
        isInvalid={!!err("reporter_handle")}
        errorMessage={err("reporter_handle")}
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
        defaultValue={schedule?.note ?? draft?.note ?? ""}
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
