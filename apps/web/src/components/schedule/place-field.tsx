"use client";

// 일정 올리기의 장소. 위의 [목록에서 · 지도 링크로 · 이름만 적기] 중 하나로 정한다(좁은 화면에서도 한 줄에 들어가게 짧게):
//   목록에서 고르기(이미 있는 장소) → 없으면 "지도 링크로 추가": 네이버지도·구글맵에서 장소를 찾아 공유 링크를 붙여 넣으면
//   이름·주소를 불러와 보여 주고, 일정을 저장할 때 장소도 함께 더한다(지도에도 바로 보인다).
//   링크 대신 주소(도로명·지번)를 넣으면 주소로 위치를 찾고, 장소 이름은 회원이 적는다.
//   링크가 없으면 "이름만 적기"(운영자가 나중에 지도에 올린다).
// 이름만 있는 장소(포스터로 채우기에서 찾은 이름, 예전에 이름만 적은 일정)는 바로 "새 장소 추가"를 펼쳐
// 그 이름으로 네이버지도를 찾게 한다. 이름만 적고 넘어가면 지도에 정확한 장소가 안 남기 때문이다.
// 링크를 안 붙이고 저장해도 그 이름은 그대로 남는다(숨은 칸).
import { extractMapLink, isUrl } from "@/lib/map-link";
import { openNaverMap } from "@/lib/open-map-app";
import { useState } from "react";
import { Button, SegmentedControl, Select, TextButton, TextField } from "@otbon/react";
import { previewNaverPlace } from "@/app/schedule/actions";
import { ExternalIcon, MapPinIcon } from "@/components/icons";
import formStyles from "@/components/form/form.module.css";
import styles from "./place-field.module.css";
import { actionErrorMessage } from "@/lib/stale-action";

type Mode = "list" | "add" | "text";

export function PlaceField({
  places,
  defaultPlaceId,
  defaultText,
  defaultUrl = null,
  error,
}: {
  places: { id: number; name: string; country: string }[];
  defaultPlaceId: number | null;
  defaultText: string | null;
  /** 예전에 이름과 함께 적어 둔 지도 링크(고칠 때 그대로 남긴다) */
  defaultUrl?: string | null;
  error?: string;
}) {
  const [mode, setMode] = useState<Mode>(!defaultPlaceId && defaultText ? (defaultUrl ? "text" : "add") : "list");
  // 지도에서 찾아볼 이름(이름만 있던 장소)
  const suggest = !defaultPlaceId && defaultText && !defaultUrl ? defaultText.trim() : "";
  const [placeId, setPlaceId] = useState<string | null>(defaultPlaceId ? String(defaultPlaceId) : null);
  const [link, setLink] = useState("");
  const [found, setFound] = useState<{ url: string; name: string; address: string; byAddress: boolean } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const options = places.map((p) => ({ value: String(p.id), label: p.country === "KR" ? p.name : `${p.name} (${p.country})` }));

  async function load(value = link) {
    const target = value.trim();
    if (!target) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await previewNaverPlace(target);
      if (res.ok) setFound({ url: target, name: res.name, address: res.address, byAddress: !!res.byAddress });
      else setMessage(res.message);
    } catch (e) {
      setMessage(actionErrorMessage(e, "장소를 불러오지 못했어요. 잠시 후 다시 해 주세요"));
    } finally {
      setBusy(false);
    }
  }

  // 정하는 방법 고르기: 해외 매장·여러 매장처럼 지도에 없는 곳은 "이름만 적기"
  const tabs = (
    <>
      <span className={formStyles.fieldLabel}>장소</span>
      <SegmentedControl
      label="장소 정하는 방법"
      items={[
        { id: "list", label: "목록에서" },
        { id: "add", label: "지도 링크로" },
        { id: "text", label: "이름만 적기" },
      ]}
      value={mode}
      onChange={(v) => setMode(v as Mode)}
      size="sm"
    />
    </>
  );

  if (mode === "text") {
    return (
      <div className={formStyles.field}>
        {tabs}
        {defaultUrl ? <input type="hidden" name="place_url" value={defaultUrl} /> : null}
        <TextField
          label="장소 이름"
          isLabelHidden
          name="place_text"
          defaultValue={defaultText ?? ""}
          placeholder="예: ○○ 카마쿠라점, 전국 ○○ 매장"
          maxLength={100}
          isInvalid={!!error}
          errorMessage={error}
          autoFocus={!defaultText}
        />
      </div>
    );
  }

  if (mode === "add") {
    return (
      <div className={formStyles.field}>
        {tabs}
      <div className={styles.add}>
        {found?.byAddress ? (
          <>
            <div className={styles.found}>
              <MapPinIcon />
              <span className={styles.foundText}>
                <b>주소로 찾은 위치</b>
                <span>{found.address}</span>
              </span>
              <TextButton size="sm" variant="neutral" onPress={() => setFound(null)}>
                바꾸기
              </TextButton>
              <input type="hidden" name="new_place_address" value={found.address} />
            </div>
            <TextField
              label="장소 이름"
              name="new_place_name"
              defaultValue={suggest}
              placeholder="예: ○○ 팝업스토어, ○○ 카페"
              maxLength={60}
              isInvalid={!!error}
              errorMessage={error}
              autoFocus
            />
          </>
        ) : found ? (
          <div className={styles.found}>
            <MapPinIcon />
            <span className={styles.foundText}>
              <b>{found.name}</b>
              {found.address ? <span>{found.address}</span> : null}
            </span>
            <TextButton size="sm" variant="neutral" onPress={() => setFound(null)}>
              바꾸기
            </TextButton>
            <input type="hidden" name="new_place_url" value={found.url} />
          </div>
        ) : (
          <>
            {/* 링크를 안 붙이고 저장하면 이 이름이 장소로 남는다 */}
            {suggest ? <input type="hidden" name="place_text" value={suggest} /> : null}
            <ol className={styles.steps}>
              <li>
                {suggest ? (
                  <>
                    <b>{suggest}</b> 장소를 지도에서 찾아요
                  </>
                ) : (
                  "지도 앱에서 장소를 찾아요 (국내는 네이버지도, 해외는 구글맵이 편해요)"
                )}
                <span className={styles.mapButtons}>
                  <Button onPress={() => openNaverMap(suggest)} variant="secondary" size="sm" iconEnd={<ExternalIcon />}>
                    네이버지도
                  </Button>
                  <Button
                    href={suggest ? `https://www.google.com/maps/search/${encodeURIComponent(suggest)}` : "https://www.google.com/maps"}
                    isExternal
                    variant="secondary"
                    size="sm"
                    iconEnd={<ExternalIcon />}
                  >
                    구글맵
                  </Button>
                </span>
              </li>
              <li>장소의 ‘공유 → 링크 복사’를 눌러 아래에 붙여 넣어요. 주소를 적어도 돼요</li>
            </ol>
            <div className={formStyles.rowTop}>
              <TextField
                label="지도 링크 또는 주소"
                isLabelHidden
                value={link}
                onChange={(v) => {
                  // 지도 앱 "공유"로 복사한 글([네이버지도] 이름·주소·링크)을 붙여 넣으면 링크만 남기고 바로 불러온다
                  const next = extractMapLink(v);
                  setLink(next);
                  if (next !== v && isUrl(next)) void load(next);
                }}
                placeholder="https://naver.me/… 또는 서울 ○○구 ○○로 12"
                isInvalid={!!message || !!error}
                errorMessage={message ?? error}
                className={formStyles.grow}
              />
              <Button variant="secondary" isPending={busy} isDisabled={!link.trim()} onPress={() => load()}>
                불러오기
              </Button>
            </div>
          </>
        )}
      </div>
      </div>
    );
  }

  return (
    <div className={formStyles.field}>
      {tabs}
      <Select
        label="장소"
        isLabelHidden
        name="place_id"
        options={options}
        value={placeId}
        onChange={setPlaceId}
        allowEmpty
        placeholder="목록에서 고르기"
        isInvalid={!!error}
        errorMessage={error}
      />
    </div>
  );
}
