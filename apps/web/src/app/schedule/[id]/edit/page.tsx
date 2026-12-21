import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { FormPageHead } from "@/components/form/form-section";
import { MemberScheduleForm } from "@/components/schedule/member-schedule-form";
import { DeleteMemberSchedule } from "@/components/schedule/delete-member-schedule";
import { getFandomTags, getPublicPlaces } from "@/lib/content";
import { requireMember } from "@/lib/member";
import { isOperatorMember } from "@/lib/operator";
import { getScheduleReporter, isScheduleReporter } from "@/lib/schedule-reporter";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { mediaUrl } from "@/lib/supabase/public";
import styles from "@/app/me/page.module.css";

export const metadata: Metadata = { title: "일정 수정하기", robots: { index: false, follow: false } };
export const instant = false;

// 회원이 자기가 올린 일정(또는 스레드로 제보한 일정)을 고친다. 그 밖의 일정이면 없는 페이지로 보인다.
export default async function EditMemberSchedulePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const viewer = await requireMember(`/schedule/${id}/edit`);
  const supabase = await createClient();
  const [{ data: mine }, places, fandomTags, operator] = await Promise.all([
    supabase
      .from("schedules")
      .select("id, kind, title, starts_on, ends_on, starts_at, month_only, place_id, place_text, place_url, source_url, buy_url, image_credit, note, perks, perk_note, status, moderated_at, image_paths, schedule_tags(tags(name))")
      .eq("id", id)
      .eq("author_id", viewer.id)
      .maybeSingle(),
    getPublicPlaces(),
    getFandomTags(),
    isOperatorMember(viewer.id),
  ]);
  // 내 일정이 아니면: 이 일정을 스레드로 제보한 회원만 고칠 수 있다(지우기·공개 설정은 안 된다)
  let s = mine;
  let asReporter = false;
  if (!s && (await isScheduleReporter(viewer.profile?.threadsHandle, id))) {
    const { data } = await createAdminClient()
      .from("schedules")
      .select("id, kind, title, starts_on, ends_on, starts_at, month_only, place_id, place_text, place_url, source_url, buy_url, image_credit, note, perks, perk_note, status, moderated_at, image_paths, schedule_tags(tags(name))")
      .eq("id", id)
      .maybeSingle();
    s = data;
    asReporter = !!data;
  }
  if (!s) notFound();
  const reporterHandle = operator && !asReporter ? await getScheduleReporter(s.id) : null;

  return (
    <PageShell>
      <div className={styles.formPage}>
        <FormPageHead
          title="일정 수정하기"
          description={asReporter ? "제보해 주신 일정이에요. 바뀐 날짜나 장소가 있으면 수정해 주세요. 고친 내용은 운영자가 한 번 더 확인해요." : "바뀐 날짜나 장소가 있으면 수정해 주세요."}
        />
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
            reporter={operator && !asReporter}
            reporterEdit={asReporter}
          />
        )}
        {asReporter ? null : (
          <div>
            <DeleteMemberSchedule id={s.id} title={s.title} />
          </div>
        )}
      </div>
    </PageShell>
  );
}
