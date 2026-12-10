"use client";

// 장소 등록·고치기. 국내 장소는 네이버지도, 해외 장소는 구글맵 링크를 쓴다.
// 공유 링크를 붙여 넣고 "좌표 찾기"를 누르면 위도·경도를 채운다(지도 페이지의 핀).
import { useState, useTransition } from "react";
import { Button, Checkbox, Select, TextField } from "@otbon/react";
import type { Tables } from "@duckeep/shared";
import { findCoordsFromAddress, findCoordsFromLink, savePlace } from "@/app/admin/actions";
import { FormStatus } from "@/components/form/form-status";
import { useFormAction } from "@/components/form/use-form-action";
import formStyles from "@/components/form/form.module.css";

const KIND_OPTIONS = [
  { value: "popup", label: "팝업스토어" },
  { value: "cafe", label: "콜라보 카페" },
  { value: "shop", label: "샵·매장" },
  { value: "exhibition", label: "전시" },
  { value: "other", label: "기타" },
];

const COUNTRY_OPTIONS = [
  { value: "KR", label: "한국 (네이버지도)" },
  { value: "JP", label: "일본 (구글맵)" },
  { value: "TW", label: "대만 (구글맵)" },
  { value: "CN", label: "중국 (구글맵)" },
  { value: "HK", label: "홍콩 (구글맵)" },
  { value: "TH", label: "태국 (구글맵)" },
  { value: "US", label: "미국 (구글맵)" },
  { value: "ZZ", label: "그 밖의 나라 (구글맵)" },
];

type Props = { place?: Tables<"places">; lists: Tables<"map_lists">[]; /** 게시물에서 왔으면 저장 뒤 그 게시물로 돌아간다 */ returnPost?: number };

export function PlaceForm({ place, lists, returnPost }: Props) {
  const { state, pending, onSubmit, onInput, err } = useFormAction(savePlace);
  const [country, setCountry] = useState(place?.country ?? "KR");
  const isDomestic = country === "KR";
  const [googleUrl, setGoogleUrl] = useState(place?.google_url ?? "");
  const [naverUrl, setNaverUrl] = useState(place?.naver_url ?? "");
  const mapUrl = isDomestic ? naverUrl : googleUrl;
  const [lat, setLat] = useState(place?.lat != null ? String(place.lat) : "");
  const [lng, setLng] = useState(place?.lng != null ? String(place.lng) : "");
  const [address, setAddress] = useState(place?.address ?? "");
  const [coordMessage, setCoordMessage] = useState<string | null>(null);
  const [finding, startFinding] = useTransition();

  const findCoords = () =>
    startFinding(async () => {
      setCoordMessage(null);
      const result = await findCoordsFromLink(mapUrl.trim());
      if (result.ok) {
        setLat(result.lat.toFixed(6));
        setLng(result.lng.toFixed(6));
        setCoordMessage("좌표를 찾았어요");
      } else {
        setCoordMessage(result.message);
      }
    });

  const findByAddress = () =>
    startFinding(async () => {
      setCoordMessage(null);
      const result = await findCoordsFromAddress(address);
      if (result.ok) {
        setLat(result.lat.toFixed(6));
        setLng(result.lng.toFixed(6));
        setCoordMessage(result.roadAddress ? `좌표를 찾았어요 (${result.roadAddress})` : "좌표를 찾았어요");
      } else {
        setCoordMessage(result.message);
      }
    });

  /** "37.5665, 126.978"처럼 한 번에 붙여 넣어도 나눠 넣는다 */
  const onLatChange = (v: string) => {
    const m = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/.exec(v);
    if (m) {
      setLat(m[1]);
      setLng(m[2]);
    } else setLat(v);
  };

  return (
    <form className={formStyles.form} onSubmit={onSubmit} onInput={onInput} noValidate>
      {returnPost ? <input type="hidden" name="return_post" value={returnPost} /> : null}
      {place ? <input type="hidden" name="id" value={place.id} /> : null}

      <TextField label="장소 이름" name="name" defaultValue={place?.name ?? ""} maxLength={60} isInvalid={!!err("name")} errorMessage={err("name")} />
      <div className={formStyles.split}>
        <Select label="종류" name="kind" options={KIND_OPTIONS} defaultValue={place?.kind ?? "popup"} />
        <Select
          label="나라"
          name="country"
          options={
            COUNTRY_OPTIONS.some((o) => o.value === country)
              ? COUNTRY_OPTIONS
              : [...COUNTRY_OPTIONS, { value: country, label: `${country} (구글맵)` }]
          }
          value={country}
          onChange={(v) => v && setCountry(v)}
          isInvalid={!!err("country")}
          errorMessage={err("country")}
        />
      </div>
      <div className={formStyles.rowEnd}>
        <TextField label="주소" name="address" value={address} onChange={setAddress} maxLength={200} className={formStyles.grow} />
        {isDomestic ? (
          <Button variant="outline" onPress={findByAddress} isPending={finding} isDisabled={!address.trim()}>
            주소로 좌표 찾기
          </Button>
        ) : null}
      </div>
      <div className={formStyles.split}>
        <TextField
          label="시작일"
          name="starts_on"
          defaultValue={place?.starts_on ?? ""}
          placeholder="2026-12-10"
          description="상설 매장이면 비워 두세요"
          isInvalid={!!err("starts_on")}
          errorMessage={err("starts_on")}
        />
        <TextField
          label="종료일"
          name="ends_on"
          defaultValue={place?.ends_on ?? ""}
          placeholder="2026-12-31"
          isInvalid={!!err("ends_on")}
          errorMessage={err("ends_on")}
        />
      </div>

      <fieldset className={formStyles.box}>
        <legend className={formStyles.label}>지도</legend>
        {/* 고른 나라에 맞는 지도 링크 칸만 보인다. 다른 쪽 값은 지우지 않고 그대로 둔다 */}
        {isDomestic ? <input type="hidden" name="google_url" value={googleUrl} /> : <input type="hidden" name="naver_url" value={naverUrl} />}
        <div className={formStyles.rowEnd}>
          {isDomestic ? (
            <TextField
              label="네이버지도 공유 링크"
              name="naver_url"
              type="url"
              inputMode="url"
              value={naverUrl}
              onChange={setNaverUrl}
              placeholder="https://naver.me/…"
              isInvalid={!!err("naver_url")}
              errorMessage={err("naver_url")}
              className={formStyles.grow}
            />
          ) : (
            <TextField
              label="구글맵 공유 링크"
              name="google_url"
              type="url"
              inputMode="url"
              value={googleUrl}
              onChange={setGoogleUrl}
              placeholder="https://maps.app.goo.gl/…"
              isInvalid={!!err("google_url")}
              errorMessage={err("google_url")}
              className={formStyles.grow}
            />
          )}
          <Button variant="outline" onPress={findCoords} isPending={finding} isDisabled={!/^https?:\/\/./.test(mapUrl.trim())}>
            좌표 찾기
          </Button>
        </div>
        {coordMessage ? (
          <p className={formStyles.help} role="status">
            {coordMessage}
          </p>
        ) : null}
        <div className={formStyles.split}>
          <TextField
            label="위도"
            name="lat"
            inputMode="decimal"
            value={lat}
            onChange={onLatChange}
            placeholder="37.5665"
            isInvalid={!!err("lat")}
            errorMessage={err("lat")}
          />
          <TextField
            label="경도"
            name="lng"
            inputMode="decimal"
            value={lng}
            onChange={setLng}
            placeholder="126.9780"
            isInvalid={!!err("lng")}
            errorMessage={err("lng")}
          />
        </div>
        <p className={formStyles.help}>좌표가 있어야 지도 페이지에 핀이 생겨요. 좌표 찾기가 안 되면 구글맵에서 핀을 길게 누르면 나오는 “37.5, 126.9” 숫자를 위도 칸에 붙여 넣어도 돼요.</p>
      </fieldset>

      <fieldset className={formStyles.box}>
        <legend className={formStyles.label}>저장 목록</legend>
        <Select
          label="어느 목록에 넣을까요"
          name="map_list_id"
          options={[{ value: "", label: "목록 없음" }, ...lists.map((l) => ({ value: String(l.id), label: l.name }))]}
          defaultValue={place?.map_list_id != null ? String(place.map_list_id) : ""}
          description={lists.length ? undefined : "저장 목록 화면에서 지역·주제별 목록을 먼저 만들어 주세요"}
        />
        <Checkbox name="saved_to_list" defaultSelected={place?.saved_to_list ?? false}>
          구글맵·네이버지도 목록에도 저장했어요
        </Checkbox>
      </fieldset>

      <FormStatus state={state} />
      <Button type="submit" size="lg" isFullWidth isPending={pending}>
        {place ? "저장" : "장소 등록"}
      </Button>
    </form>
  );
}
