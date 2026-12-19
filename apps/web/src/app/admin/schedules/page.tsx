import type { Metadata } from "next";
import { Button, EmptyState } from "@otbon/react";
import { ANIME_FORMAT_LABEL, isAnimeKind, SCHEDULE_KIND_LABEL, scheduleLastDay, toSeoulDate } from "@duckeep/shared";
import { AdminShell } from "@/components/admin/admin-shell";
import { PlusIcon } from "@/components/icons";
import { requireAdmin } from "@/lib/admin";
import { listSchedules } from "@/lib/admin-data";
import { mediaUrl } from "@/lib/supabase/public";
import { SchedulesTable, type ScheduleRowView } from "./schedules-table";

export const metadata: Metadata = { title: "일정", robots: { index: false, follow: false } };
export const instant = false;

export default async function AdminSchedulesPage() {
  await requireAdmin();
  const list = await listSchedules();
  const today = toSeoulDate(new Date().toISOString());
  const rows: ScheduleRowView[] = list.map((s) => ({
    id: s.id,
    title: s.title,
    kindLabel: isAnimeKind(s.kind) ? `애니 · ${ANIME_FORMAT_LABEL[s.kind]}` : SCHEDULE_KIND_LABEL[s.kind],
    startsOn: s.starts_on,
    endsOn: s.ends_on,
    monthOnly: s.month_only,
    place: s.placeName ?? s.place_text,
    tags: s.tags,
    thumbUrl: mediaUrl(s.image_paths?.[0]),
    hidden: s.status === "hidden",
    byMember: s.byMember,
    // 날짜 미정(월만) 판매는 그달이 지나도 날짜가 정해질 때까지 지난 일정으로 치지 않는다
    past: !s.month_only && scheduleLastDay(s.starts_on, s.ends_on, s.kind) < today,
  }));

  return (
    <AdminShell
      title="일정"
      width="wide"
      back={{ href: "/admin", label: "대시보드" }}
      end={
        <Button href="/admin/schedules/new" size="sm" iconStart={<PlusIcon />}>
          새 일정
        </Button>
      }
    >
      {rows.length ? (
        <SchedulesTable rows={rows} />
      ) : (
        <EmptyState
          title="아직 올린 일정이 없어요"
          description="일정을 올리면 홈의 ‘이번 주 일정’과 일정 페이지에 나와요."
          action={<Button href="/admin/schedules/new">첫 일정 올리기</Button>}
        />
      )}
    </AdminShell>
  );
}
