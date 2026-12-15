// 찜한 게시물·저장한 일정·즐겨찾기한 최애. 로그인 없이 이 기기에만 저장한다(로그인하면 계정에도 맞춘다).
import { createLocalList } from "./local-list";

export type SavedPost = { id: number; href: string; title: string; label: string | null; thumbUrl: string | null; savedAt: string };
export type SavedSchedule = { id: number; href: string; title: string; startsOn: string; endsOn: string | null; savedAt: string };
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

// 예전 이름 그대로 쓰는 곳을 위해 둔다
export const useSavedPosts = savedPosts.useList;
export const useIsSaved = savedPosts.useHas;
export const toggleSaved = savedPosts.toggle;
export const removeSaved = savedPosts.remove;
