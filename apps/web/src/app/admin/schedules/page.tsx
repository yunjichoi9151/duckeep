import type { Metadata } from "next";
import { Badge, Button, EmptyState, List, ListItem } from "@otbon/react";
import { formatPeriod, SCHEDULE_KIND_LABEL, toSeoulDate } from "@duckeep/shared";
import { AdminShell } from "@/components/admin/admin-shell";
import { PlusIcon } from "@/components/icons";
import { requireAdmin } from "@/lib/admin";
import { listSchedules, type AdminSchedule } from "@/lib/admin-data";
import styles from "../posts/[id]/page.module.css";

export const metadata: Metadata = { title: "일정", robots: { index: false, follow: false } };
export const instant = false;

export default async function AdminSchedulesPage() {
  await requireAdmin();
  const list = await listSchedules();
  const today = toSeoulDate(new Date().toISOString());
  const isPast = (s: AdminSchedule) => (s.ends_on ?? s.starts_on) < today;
  const upcoming = list.filter((s) => !isPast(s)).sort((a, b) => a.starts_on.localeCompare(b.starts_on));
  const past = list.filter(isPast);

  const row = (s: AdminSchedule) => (
    <ListItem
      key={s.id}
      href={`/admin/schedules/${s.id}`}
      title={s.title}
      description={[SCHEDULE_KIND_LABEL[s.kind], formatPeriod(s.starts_on, s.ends_on), s.placeName, s.tags.map((t) => `#${t}`).join(" ")]
        .filter(Boolean)
        .join(" · ")}
      end={s.status === "hidden" ? <Badge tone="neutral">숨김</Badge> : s.author_id ? <Badge tone="info">회원</Badge> : null}
    />
  );

  return (
    <AdminShell
      title="일정"
      back={{ href: "/admin", label: "대시보드" }}
      end={
        <Button href="/admin/schedules/new" size="sm" iconStart={<PlusIcon />}>
          새 일정
        </Button>
      }
    >
      <p className={styles.note}>
        행사(생일카페·팝업·콜라보카페·전시·공연)·발매·예약 판매 일정을 올려요. 세부 종류는 일정 이름에 적어 주세요(예: 우사기 생일카페 @홍대). 최애 태그를 달면 최애 페이지와 홈의 &lsquo;이번 주 일정&rsquo;에 함께 나와요.
      </p>
      {list.length ? (
        <>
          <section className={styles.section} aria-labelledby="upcoming-title">
            <h2 id="upcoming-title" className={styles.sectionTitle}>
              진행 중·다가오는 일정 {upcoming.length}개
            </h2>
            {upcoming.length ? <List aria-label="진행 중·다가오는 일정">{upcoming.map(row)}</List> : <p className={styles.note}>없어요.</p>}
          </section>
          {past.length ? (
            <section className={styles.section} aria-labelledby="past-title">
              <h2 id="past-title" className={styles.sectionTitle}>
                지난 일정 {past.length}개
              </h2>
              <List aria-label="지난 일정">{past.map(row)}</List>
            </section>
          ) : null}
        </>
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
