"use client";

// 회원이 일정을 올리거나 고치는 폼. 운영자 폼보다 단순하다: 이미 있는 작품 태그만 고르고, 출처 링크는 넣으면 좋고(공식이 아닌 글도 된다), 꼭 넣지 않아도 된다.
// 묶음 카드: ① 포스터·사진(선택) ② 무슨 일정(필수) ③ 언제·어디서(필수) ④ 출처(선택) + 접어 둔 "더 알려 주기"(시작 시각·구매처·특전·메모)
// 새 일정에서 포스터를 처음 올리면 AI가 포스터를 읽어 빈 칸만 채운다(posterFill). 채운 값은 후보이고 회원이 확인한다.
// 칸 밑 설명은 두지 않는다. 규칙(제휴 링크 금지 등)은 어겼을 때 오류 문구로만 알린다.
// 하루짜리 일정은 종료일이 시작일과 같다(시작일을 고르면 종료일이 따라 채워진다).
// 구매처 링크는 넣을 수 있지만 내 수익이 되는 제휴 링크는 받지 않는다.
import Link from "next/link";
import { useState } from "react";
import { Button, Checkbox, DatePicker, SegmentedControl, Select, TextArea, TextButton, TextField, toast } from "@otbon/react";
import { ANIME_FORMAT_LABEL, SCHEDULE_KIND_LABEL, SCHEDULE_KINDS, scheduleKindGroup, type ScheduleKind } from "@duckeep/shared";
import { fillFromPoster, saveMemberSchedule, type MemberScheduleState } from "@/app/schedule/actions";
import { FormStatus } from "@/components/form/form-status";
import { useFormAction } from "@/components/form/use-form-action";
import { WorkTagSelect } from "@/components/form/work-tag-select";
import { FormNotice, FormSection } from "@/components/form/form-section";
import { usePhotoUploads } from "@/components/form/use-photo-uploads";
import { PhotoField } from "@/components/form/photo-field";
import formStyles from "@/components/form/form.module.css";
import { TimeSelect } from "@/components/form/time-select";
import { MonthPick } from "./month-pick";
import { PerksField } from "@/components/admin/perks-field";
import { PlaceField } from "./place-field";
import { SparkleIcon } from "@/components/icons";
import { parsePerks } from "@/lib/perks";
import { actionErrorMessage } from "@/lib/stale-action";

const KIND_OPTIONS = SCHEDULE_KINDS.map((k) => ({ value: k, label: SCHEDULE_KIND_LABEL[k] }));

export type MemberScheduleValues = {
  id: number;
  kind: string;
  title: string;
  starts_on: string;
  ends_on: string | null;
  starts_at: string | null;
  /** 날짜가 월까지만 정해진 판매(starts_on은 그달 1일) */
  month_only?: boolean;
  place_id: number | null;
  place_text: string | null;
  place_url: string | null;
  source_url: string | null;
  image_credit?: string | null;
  /** 제보자 스레드 아이디(운영자 계정만 적는다) */
  reporter_handle?: string | null;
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
  /** 포스터로 채우기(AI)를 쓸 수 있는지(서버에 키가 있을 때) */
  posterFill?: boolean;
  /** 운영자 계정이면 제보자 칸을 보인다 */
  reporter?: boolean;
  /** 제보자가 고치는 중: 공개 설정은 바꿀 수 없다 */
  reporterEdit?: boolean;
};

const squash = (v: string) => v.toLowerCase().replace(/[\s·.,!?()\-_/:「」『』\[\]]/g, "");

export function MemberScheduleForm({ schedule, places, fandomTags, initialTags, ownerId, posterFill = false, reporter = false, reporterEdit = false }: Props) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(
    saveMemberSchedule as (prev: MemberScheduleState, fd: FormData) => Promise<MemberScheduleState>,
  );
  const dup = (state as MemberScheduleState)?.duplicates;
  const [startsOn, setStartsOn] = useState<string | null>(schedule?.starts_on ?? null);
  const [endsOn, setEndsOn] = useState<string | null>(schedule ? (schedule.ends_on ?? schedule.starts_on) : null);
  const [startsAt, setStartsAt] = useState<string | null>(schedule?.starts_at?.slice(0, 5) ?? null);
  const [kind, setKind] = useState<string>(schedule?.kind ? scheduleKindGroup(schedule.kind as ScheduleKind) : "event");
  const [tags, setTags] = useState<Set<string>>(new Set(schedule?.tags ?? initialTags ?? []));
  const photos = usePhotoUploads({ bucket: "media", ownerId, folder: (id) => `members/${id}`, max: 10, initial: schedule?.photos });
  const sale = kind === "release" || kind === "preorder";
  // 애니는 종류에서 "애니"를 고른 뒤 극장판 / TV·OTT를 한 번 더 고른다(저장되는 종류는 anime_movie · anime_tv)
  const [animeFormat, setAnimeFormat] = useState<"anime_movie" | "anime_tv">(schedule?.kind === "anime_tv" ? "anime_tv" : "anime_movie");
  const anime = kind === "anime_movie";
  const movie = anime && animeFormat === "anime_movie";
  const tv = anime && animeFormat === "anime_tv";
  const savedKind = anime ? animeFormat : kind;
  // 판매 날짜가 아직 월까지만 정해졌으면 연·월만 고른다
  const [monthOnly, setMonthOnly] = useState(!!schedule?.month_only);
  const [month, setMonth] = useState<string | null>(schedule?.month_only ? (schedule.ends_on ? `${schedule.starts_on.slice(0, 4)}-00` : schedule.starts_on.slice(0, 7)) : null);
  // 날짜 미정은 모든 종류에서(판매·행사·애니·기타)
  const byMonth = monthOnly;
  // 판매는 온라인/매장을 고른다. 고칠 때 장소가 있으면 매장
  const [where, setWhere] = useState<"online" | "store">(schedule && (schedule.place_id || schedule.place_text) ? "store" : "online");
  const online = sale && where === "online";
  const [title, setTitle] = useState(schedule?.title ?? "");
  const [note, setNote] = useState(schedule?.note ?? "");
  const [perkNote, setPerkNote] = useState(schedule?.perk_note ?? "");
  // 장소 칸은 스스로 상태를 가지므로, 포스터에서 장소를 찾으면 새 기본값으로 다시 그린다
  const [placeSeed, setPlaceSeed] = useState({ n: 0, id: schedule?.place_id ?? null, text: schedule?.place_text ?? null });
  const [reading, setReading] = useState(false);
  // 서버가 AI를 멈춰 두었다고 알리면(키 오류·크레딧 부족) 이 화면에서는 버튼을 숨긴다
  const [aiOff, setAiOff] = useState(false);
  const [extraOpen, setExtraOpen] = useState<boolean | null>(null);

  /** 포스터를 읽어 빈 칸만 채운다(회원이 이미 적은 값은 그대로) */
  async function readPoster(path: string) {
    setReading(true);
    try {
      const res = await fillFromPoster(path);
      if (!res.ok) {
        if (res.off) setAiOff(true);
        toast.show({ message: res.message, icon: "error" });
        return;
      }
      const g = res.guess;
      const filled: string[] = [];
      if (g.title && !title.trim()) {
        setTitle(g.title);
        filled.push("이름");
      }
      if (g.works.length && !tags.size) {
        const wants = g.works.map(squash).filter((w) => w.length > 1);
        const hits = fandomTags
          .filter((t) => [t.name, t.work ?? "", ...(t.aliases ?? [])].map(squash).some((n) => n.length > 1 && wants.some((w) => w.includes(n) || n.includes(w))))
          .map((t) => t.name);
        if (hits.length) {
          setTags(new Set(hits.slice(0, 3)));
          filled.push("작품");
        }
      }
      if (g.kind && !schedule) {
        // 애니는 종류 칸에 "애니"(anime_movie)를 두고 극장판/TV·OTT를 따로 고른다
        setKind(g.kind === "anime_tv" ? "anime_movie" : g.kind);
        if (g.kind === "anime_movie" || g.kind === "anime_tv") setAnimeFormat(g.kind);
      }
      if (g.startsOn && !startsOn) {
        setStartsOn(g.startsOn);
        setEndsOn(g.endsOn && g.endsOn >= g.startsOn ? g.endsOn : g.startsOn);
        filled.push("날짜");
      }
      if (g.startsAt && !startsAt) setStartsAt(g.startsAt);
      if (!placeSeed.id && !placeSeed.text && (res.placeId || g.place)) {
        // 판매 포스터에 매장이 적혀 있으면 매장 판매로
        if (g.kind === "release") setWhere("store");
        setPlaceSeed({ n: placeSeed.n + 1, id: res.placeId, text: res.placeId ? null : g.place });
        filled.push("장소");
      }
      let extra = false;
      if (g.note && !note.trim()) {
        setNote(g.note);
        extra = true;
      }
      if (g.perks && !perkNote.trim()) {
        setPerkNote(g.perks);
        extra = true;
      }
      if (extra) setExtraOpen(true);
      toast.show({
        message: filled.length ? `포스터에서 ${filled.join("·")}을 채웠어요. 맞는지 확인해 주세요` : "포스터에서 채울 내용을 찾지 못했어요",
        icon: filled.length ? "success" : "info",
      });
    } catch (e) {
      toast.show({ message: actionErrorMessage(e, "포스터를 읽지 못했어요. 잠시 후 다시 해 주세요"), icon: "error" });
    } finally {
      setReading(false);
    }
  }

  const onPhotos = async (files: File[]) => {
    const firstUpload = photos.paths.length === 0;
    try {
      const done = await photos.upload(files);
      if (posterFill && !aiOff && !schedule && firstUpload && done[0]) await readPoster(done[0]);
    } catch (e) {
      toast.show({ message: actionErrorMessage(e, (e as Error).message), icon: "error" });
    }
  };

  // 시작일을 고르면 종료일이 비었거나 더 앞일 때 같은 날로 맞춘다(하루짜리는 그대로 두면 된다)
  const pickStart = (v: string | null) => {
    setStartsOn(v);
    // 행사는 종료일을 시작일로 채워 두고, 판매는 비워 둔다(마감일이 없으면 시작 후 7일만 보인다)
    // 애니도 판매처럼 비워 둔다(상영 종료일·종영일은 모르는 경우가 많다)
    if (v && !sale && !anime && (!endsOn || endsOn < v)) setEndsOn(v);
    else if (v && (sale || anime) && endsOn && endsOn < v) setEndsOn(null);
  };

  // 고칠 때 선택 칸에 이미 값이 있으면 "더 알려 주기"를 펼쳐 둔다
  // 접힌 칸에 오류가 있으면 펼쳐서 보이게 한다
  const extraError = !!(err("buy_url") || err("perk_note") || err("note"));
  const hasExtra = extraError || (extraOpen ?? !!(schedule && (schedule.buy_url || schedule.note || schedule.perk_note || parsePerks(schedule.perks).length || (schedule.status !== "published" && !reporterEdit))));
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

      <FormSection step={1} title="포스터·사진">
        <PhotoField label="사진" items={photos.photos} onSelect={onPhotos} onRemove={photos.remove} onMove={photos.move} maxCount={10} isDisabled={pending || reading} />
        {reading ? (
          <p className={formStyles.reading} role="status">
            <span className={formStyles.readingDot} aria-hidden="true" />
            포스터를 읽고 있어요
          </p>
        ) : posterFill && !aiOff && !schedule && photos.paths.length ? (
          <span>
            <TextButton size="sm" iconStart={<SparkleIcon />} onPress={() => readPoster(photos.paths[0])}>
              대표 사진으로 빈 칸 채우기
            </TextButton>
          </span>
        ) : null}
      </FormSection>

      <FormSection step={2} title="무슨 일정인가요" required>
        <TextField
          label="일정 이름"
          name="title"
          value={title}
          onChange={setTitle}
          placeholder="예: ○○ 생일카페, △△ 팝업스토어"
          maxLength={100}
          isInvalid={!!err("title")}
          errorMessage={err("title")}
        />
        <div className={formStyles.field}>
          <span className={formStyles.fieldLabel}>작품</span>
          <WorkTagSelect label="작품" tags={fandomTags} selected={tags} onChange={setTags} error={err("tags")} />
        </div>
        <input type="hidden" name="kind" value={savedKind} />
        <Select label="종류" options={KIND_OPTIONS} value={kind} onChange={(v) => v && setKind(v)} />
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
      </FormSection>

      <FormSection step={3} title={sale ? "언제, 어디서 사나요" : movie ? "언제, 어디서 개봉하나요" : tv ? "언제 방송하나요" : "언제, 어디서 하나요"} required>
        <Checkbox isSelected={monthOnly} onChange={setMonthOnly}>
          날짜 미정 (몇 월이나 몇 년인지만 알아요)
        </Checkbox>
        {byMonth ? (
          <MonthPick value={month} onChange={setMonth} error={err("month")} allowUndated={reporter} what={sale ? "판매" : movie ? "개봉" : tv ? "방영" : ""} />
        ) : (
          <>
            <div className={formStyles.split}>
              <DatePicker label={sale ? "판매 시작일" : movie ? "개봉일" : tv ? "첫 방송일" : "시작일"} name="starts_on" value={startsOn} onChange={pickStart} isInvalid={!!err("starts_on")} errorMessage={err("starts_on")} />
              <DatePicker
                label={sale ? "판매 마감일 (선택)" : movie ? "상영 종료일 (선택)" : tv ? "종영일 (선택)" : "종료일"}
                name="ends_on"
                value={endsOn}
                onChange={setEndsOn}
                minValue={startsOn ?? undefined}
                isInvalid={!!err("ends_on")}
                errorMessage={err("ends_on")}
              />
            </div>
            {/* 시작 시각(여는 시각·발매 시각·첫 방송 시각). 하루 종일이면 비워 둔다. 극장판 개봉은 시각이 없다 */}
            {movie ? null : (
              <TimeSelect
                label={tv ? "첫 방송 시각" : "시작 시각"}
                name="starts_at"
                value={startsAt}
                onChange={setStartsAt}
                errorMessage={err("starts_at")}
              />
            )}
          </>
        )}
        {sale ? <input type="hidden" name="sale_where" value={where} /> : null}
        {sale ? (
          <SegmentedControl
            label="어디서 파나요"
            items={[
              { id: "online", label: "온라인" },
              { id: "store", label: "매장" },
            ]}
            value={where}
            onChange={(v) => setWhere(v as "online" | "store")}
            size="sm"
            isFitContent
          />
        ) : null}
        {tv ? null : online ? (
          <TextField
            label="구매처 주소"
            name="buy_url"
            type="text"
            inputMode="url"
            defaultValue={schedule?.buy_url ?? ""}
            placeholder="https://… 판매·예약 페이지"
            isInvalid={!!err("buy_url")}
            errorMessage={err("buy_url")}
          />
        ) : (
          <PlaceField key={placeSeed.n} places={places} defaultPlaceId={placeSeed.id} defaultText={placeSeed.text} defaultUrl={schedule?.place_url ?? null} error={err("place_id") ?? err("place_text")} />
        )}
      </FormSection>

      <FormSection step={4} title="출처">
        <TextField
          label="출처 링크"
          name="source_url"
          type="text"
          inputMode="url"
          defaultValue={schedule?.source_url ?? ""}
          placeholder="https://… 공지나 글 주소"
          isInvalid={!!err("source_url")}
          errorMessage={err("source_url")}
        />
        <TextField
          label="사진 출처 (선택)"
          name="image_credit"
          defaultValue={schedule?.image_credit ?? ""}
          placeholder="예: ○○ 공식 트위터"
          maxLength={100}
          isInvalid={!!err("image_credit")}
          errorMessage={err("image_credit")}
        />
        {reporter ? (
          // 운영자 계정만: 제보받아 올린 일정이면 제보자 스레드 아이디. 그 아이디로 인증한 회원에게 깃털이 가고 상세에 이름이 걸린다
          <TextField
            label="제보자 스레드 아이디"
            name="reporter_handle"
            defaultValue={schedule?.reporter_handle ?? ""}
            placeholder="예: 아이디 또는 프로필 주소"
            isInvalid={!!err("reporter_handle")}
            errorMessage={err("reporter_handle")}
          />
        ) : null}
      </FormSection>

      {/* 선택 칸은 접어 둔다(닫혀 있어도 칸은 그대로 함께 저장된다) */}
      <details className={formStyles.more} open={hasExtra}>
        <summary>
          <span className={formStyles.moreTitle}>더 알려 주기</span>
          <span className={formStyles.moreHint}>{online ? "" : sale ? "온라인 구매처 · " : "예매·구매처 · "}특전 · 메모</span>
        </summary>
        <div className={formStyles.moreBody}>
          {online ? null : (
            <TextField
              label={sale ? "온라인 구매처 주소" : "예매·구매처 주소"}
              name="buy_url"
              type="text"
              inputMode="url"
              defaultValue={schedule?.buy_url ?? ""}
              placeholder="https://… 예매·판매 페이지"
              isInvalid={!!err("buy_url")}
              errorMessage={err("buy_url")}
            />
          )}
          <PerksField name="perks" defaultPerks={parsePerks(schedule?.perks)} hideHelp />
          <TextField
            label="특전 참고"
            name="perk_note"
            value={perkNote}
            onChange={setPerkNote}
            placeholder="예: 1인 1회, 소진 시 종료"
            maxLength={200}
            isInvalid={!!err("perk_note")}
            errorMessage={err("perk_note")}
          />
          <TextArea
            label="메모"
            name="note"
            value={note}
            onChange={setNote}
            placeholder="예: 예약 필수, 입장 마감 30분 전"
            maxLength={300}
            isInvalid={!!err("note")}
            errorMessage={err("note")}
          />
          {reporterEdit ? null : (
          <Select
            label="공개"
            name="status"
            options={[
              { value: "published", label: "바로 공개" },
              { value: "hidden", label: "나만 보기 (임시 저장)" },
            ]}
            defaultValue={schedule && schedule.status !== "published" ? "hidden" : "published"}
          />
          )}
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
        양도·거래 글과 청소년 이용불가(19세) 작품·굿즈·행사는 올릴 수 없어요. 신고가 쌓이면 바로 가려져요. <Link href="/terms">이용약관</Link>
      </FormNotice>
      <FormStatus state={state} />
      <Button type="submit" size="lg" isFullWidth isPending={pending}>
        {schedule ? "저장" : "일정 올리기"}
      </Button>
    </form>
  );
}
