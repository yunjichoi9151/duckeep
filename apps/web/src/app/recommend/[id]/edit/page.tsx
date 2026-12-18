import type { Metadata } from "next";
import { BragEditPage } from "@/components/brag/brag-edit-page";

export const metadata: Metadata = { title: "추천템 수정하기", robots: { index: false, follow: false } };
export const instant = false;

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  return <BragEditPage id={Number((await params).id)} kind="pick" />;
}
