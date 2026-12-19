import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { FormPageHead } from "@/components/form/form-section";
import { MemberScheduleForm } from "@/components/schedule/member-schedule-form";
import { DeleteMemberSchedule } from "@/components/schedule/delete-member-schedule";
import { getFandomTags, getPublicPlaces } from "@/lib/content";
import { requireMember } from "@/lib/member";
import { isOperatorMember } from "@/lib/operator";
import { getScheduleReporter } from "@/lib/schedule-reporter";
import { createClient } from "@/lib/supabase/server";
import { mediaUrl } from "@/lib/supabase/public";
import styles from "@/app/me/page.module.css";

export const metadata: Metadata = { title: "일정 수정하기", robots: { index: false, follow: false } };
export const instant = false;

// 회원이 자기가 올린 일정을 고친다. 남의 일정이면 없는 페이지로 보인다.
export default async function EditMemberSchedulePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const viewer = await requireMember(`/schedule/${id}/edit`);
  const supabase = await createClient();
  const [{ data: s }, places, fandomTags, operator] = await Promise.all([
    supabase
      .from("schedules")
      .select("id, kind, title, starts_on, ends_on, starts_at, month_only, place_id, place_text, place_url, source_url, buy_url, note, perks, perk_note, status, moderated_at, image_paths, schedule_tags(tags(name))")
      .eq("id", id)
      .eq("author_id", viewer.id)
      .maybeSingle(),
    getPublicPlaces(),
    getFandomTags(),
    isOperatorMember(viewer.id),
  ]);
  if (!s) notFound();
  const reporterHandle = operator ? await getScheduleReporter(s.id) : null;

  return (
    <PageShell>
      <div className={styles.formPage}>
        <FormPageHead title="일정 수정하기" description="바뀐 날짜나 장소가 있으면 수정해 주세요." />
        {s.moderated_at ? (
          <p className={styles.warn} role="alert">
            신고로 가려진 일정이에요. 고칠 수 없고, 잘못 가려졌다면 문의하기로 알려 주세요.
          </p>
        ) : (
          <MemberScheduleForm
            schedule={{
              ...s,
              reporter_handle: reporterHandle,
              tags: s.schedule_tags.flatMap((st) => (st.tags ? [st.tags.name] : [])),
              photos: (s.image_paths ?? []).map((path) => ({ path, url: mediaUrl(path) ?? "" })),
            }}
            ownerId={viewer.id}
            places={places}
            fandomTags={fandomTags}
            reporter={operator}
          />
        )}
        <div>
          <DeleteMemberSchedule id={s.id} title={s.title} />
        </div>
      </div>
    </PageShell>
  );
}
