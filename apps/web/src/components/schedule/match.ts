// 일정이 즐겨찾기한 최애에 해당하는지. 작품을 즐겨찾기하면 그 작품에 속한 캐릭터의 일정도 포함한다.
import type { ScheduleTag } from "@/lib/content";

export function matchesFavorites(tags: ScheduleTag[], favorites: Set<string>): boolean {
  if (!favorites.size) return false;
  return tags.some((t) => favorites.has(t.name) || (t.work != null && favorites.has(t.work)));
}
