// 관리자 폼 값 읽기·검사 도우미. 서버 동작(actions)에서만 쓴다.
import "server-only";
import { normalizeWebUrl } from "./map-link";

export type { ActionState } from "./admin-form-types";

export function text(fd: FormData, name: string, max = 2000): string {
  const v = fd.get(name);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export function optionalText(fd: FormData, name: string, max = 2000): string | null {
  return text(fd, name, max) || null;
}

/** http(s) 주소만 받는다(https:// 없이 적은 "web.everland.com"도 받아 붙여 준다). 비어 있으면 null, 형식이 틀리면 false */
export function optionalUrl(fd: FormData, name: string): string | null | false {
  const v = text(fd, name, 2000);
  if (!v) return null;
  return normalizeWebUrl(v) ?? false;
}

export function optionalInt(fd: FormData, name: string): number | null | false {
  const v = text(fd, name, 20).replace(/[,\s원]/g, "");
  if (!v) return null;
  return /^\d{1,9}$/.test(v) ? Number(v) : false;
}

export function optionalDate(fd: FormData, name: string): string | null | false {
  const v = text(fd, name, 20);
  if (!v) return null;
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v);
  if (!m) return false;
  const iso = `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  return Number.isNaN(Date.parse(iso)) ? false : iso;
}

/**
 * 일정 날짜 읽기(운영자·회원 폼 공용). 판매에서 "날짜 미정(월만)"을 고르면 month("2027-03")를 그달 1일로 바꾸고 마감일·시각은 비운다.
 * errors에 칸 이름(starts_on·ends_on·starts_at·month)으로 오류를 채운다.
 */
export function scheduleDates(
  fd: FormData,
  kind: string,
  errors: Record<string, string>,
): { startsOn: string | null; endsOn: string | null; startsAt: string | null; monthOnly: boolean } {
  const monthOnly = (kind === "release" || kind === "preorder") && text(fd, "month_only", 2) === "1";
  if (monthOnly) {
    const m = /^(\d{4})-(\d{2})$/.exec(text(fd, "month", 10));
    // "2027-00": 몇 월인지 모르고 연도만 안다 → 그해 1월 1일 ~ 12월 31일
    if (m && m[2] === "00") return { startsOn: `${m[1]}-01-01`, endsOn: `${m[1]}-12-31`, startsAt: null, monthOnly: true };
    const month = m && Number(m[2]) >= 1 && Number(m[2]) <= 12 ? `${m[1]}-${m[2]}` : null;
    if (!month) errors.month = "몇 년 몇 월인지 골라 주세요";
    return { startsOn: month ? `${month}-01` : null, endsOn: null, startsAt: null, monthOnly: true };
  }
  const startsOn = optionalDate(fd, "starts_on");
  const endsOn = optionalDate(fd, "ends_on");
  if (!startsOn) errors.starts_on = "시작일을 골라 주세요";
  if (endsOn === false) errors.ends_on = "날짜를 다시 골라 주세요";
  if (startsOn && endsOn && endsOn < startsOn) errors.ends_on = "시작일보다 뒤여야 해요";
  // 극장판 개봉은 시각을 받지 않는다(개봉일 하루 종일)
  const startsAt = kind === "anime_movie" ? "" : text(fd, "starts_at", 5);
  if (startsAt && !/^\d{2}:\d{2}$/.test(startsAt)) errors.starts_at = "시각을 다시 골라 주세요";
  return { startsOn: startsOn || null, endsOn: endsOn || null, startsAt: startsAt || null, monthOnly: false };
}

/** Storage에 우리가 올린 사진 경로인지(다른 값이 DB에 들어가지 않게) */
export function mediaPath(fd: FormData, name: string): string | null {
  const v = text(fd, name, 200);
  return /^(posts|items|profile)\/[a-z0-9-]{8,64}\.(jpg|jpeg|png|webp|gif)$/.test(v) ? v : null;
}

export function oneOf<T extends string>(fd: FormData, name: string, allowed: readonly T[], fallback: T): T {
  const v = text(fd, name, 50);
  return (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
}
