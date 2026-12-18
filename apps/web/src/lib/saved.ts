// 찜한 게시물·저장한 일정·즐겨찾기한 최애. 로그인 없이 이 기기에만 저장한다(로그인하면 계정에도 맞춘다).
import { createLocalList } from "./local-list";

export type SavedPost = { id: number; href: string; title: string; label: string | null; thumbUrl: string | null; savedAt: string };
export type SavedSchedule = {
  id: number;
  href: string;
  title: string;
  startsOn: string;
  endsOn: string | null;
  startsAt?: string | null;
  /** 10분 전 알림이 밤(22시~9시)인 일정에서 "알림 받기"를 골랐는지. 안 골랐으면 밤에는 보내지 않는다 */
  nightAlert?: boolean;
  savedAt: string;
};
export type FavoriteTag = { id: string; kind: "work" | "character"; savedAt: string };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

export const savedPosts = createLocalList<SavedPost>(
  "duckeep:saved",
  (v): v is SavedPost => isObj(v) && typeof v.id === "number" && typeof v.href === "string" && typeof v.title === "string",
);
export const savedSchedules = createLocalList<SavedSchedule>(
  "duckeep:saved-schedules",
  (v): v is SavedSchedule => isObj(v) && typeof v.id === "number" && typeof v.href === "string" && typeof v.startsOn === "string",
);
export const favoriteTags = createLocalList<FavoriteTag>(
  "duckeep:favorite-tags",
  (v): v is FavoriteTag => isObj(v) && typeof v.id === "string" && (v.kind === "work" || v.kind === "character"),
  50,
);

/** 최근 검색어(이 기기에만, 서버로 보내지 않는다). 최근 것부터 10개 */
export type RecentSearch = { id: string; savedAt: string };
export const recentSearches = createLocalList<RecentSearch>(
  "duckeep:recent-searches",
  (v): v is RecentSearch => isObj(v) && typeof v.id === "string",
  10,
);
/** 검색할 때마다 맨 앞으로(같은 말은 한 번만) */
export function rememberSearch(q: string) {
  const text = q.trim().slice(0, 100);
  if (!text) return;
  recentSearches.remove(text);
  recentSearches.toggle({ id: text });
}

// 예전 이름 그대로 쓰는 곳을 위해 둔다
export const useSavedPosts = savedPosts.useList;
export const useIsSaved = savedPosts.useHas;
export const toggleSaved = savedPosts.toggle;
export const removeSaved = savedPosts.remove;
