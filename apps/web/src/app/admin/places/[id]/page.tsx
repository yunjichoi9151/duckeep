import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin";
import { getPlace, listMapLists } from "@/lib/admin-data";
import { PlaceForm } from "../place-form";
import { DeletePlaceButton } from "./delete-place";
import { SavedToast } from "./saved-toast";
import styles from "../../posts/[id]/page.module.css";

export const metadata: Metadata = { title: "장소 수정하기", robots: { index: false, follow: false } };
export const instant = false;

export default async function EditPlacePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [place, lists, { saved }] = await Promise.all([getPlace(id), listMapLists(), searchParams]);
  if (!place) notFound();

  return (
    <AdminShell title="장소 수정하기" back={{ href: "/admin/places", label: "장소" }}>
      {saved ? <SavedToast message="장소를 등록했어요. 게시물의 아이템 추가에서 고를 수 있어요" /> : null}
      <PlaceForm place={place} lists={lists} />
      <div className={styles.danger}>
        <DeletePlaceButton id={place.id} name={place.name} />
      </div>
    </AdminShell>
  );
}
