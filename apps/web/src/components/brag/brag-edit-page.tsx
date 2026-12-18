// 굿즈 자랑·추천템 고치기 화면(둘이 같은 모양). 자기 글만 열린다.
import { notFound, redirect } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { FormPageHead } from "@/components/form/form-section";
import { BragForm } from "@/components/brag/brag-form";
import { bragPhotoUrl } from "@/lib/brag";
import { getFandomTags } from "@/lib/content";
import { requireMember } from "@/lib/member";
import { createClient } from "@/lib/supabase/server";
import styles from "@/app/me/page.module.css";

export async function BragEditPage({ id, kind }: { id: number; kind: "brag" | "pick" }) {
  const base = kind === "pick" ? "/recommend" : "/goods";
  const viewer = await requireMember(`${base}/${id}/edit`);
  const supabase = await createClient();
  const { data: b } = await supabase
    .from("brags")
    .select("id, author_id, kind, photo_paths, body, link_url, name_ko, items, category, price, brag_tags(tags(name))")
    .eq("id", id)
    .maybeSingle();
  if (!b || b.author_id !== viewer.id) notFound();
  if (b.kind !== kind) redirect(`${b.kind === "pick" ? "/recommend" : "/goods"}/${id}/edit`);
  const fandomTags = await getFandomTags();
  const tags = (b.brag_tags as unknown as { tags: { name: string } | null }[]).flatMap((t) => (t.tags ? [t.tags.name] : []));
  return (
    <PageShell>
      <div className={styles.formPage}>
        <FormPageHead title={kind === "pick" ? "추천템 수정하기" : "자랑글 수정하기"} description="사진 순서나 글, 작품을 수정할 수 있어요." />
        <BragForm
          fandomTags={fandomTags}
          ownerId={viewer.id}
          kind={kind}
          brag={{
            id: b.id,
            photos: b.photo_paths.map((p) => ({ path: p, url: bragPhotoUrl(p) })),
            body: b.body,
            linkUrl: b.link_url,
            nameKo: b.name_ko,
            items: Array.isArray(b.items) ? (b.items as { ko?: unknown }[]).flatMap((x) => (typeof x?.ko === "string" ? [x.ko] : [])) : [],
            category: b.category,
            price: b.price,
            tags,
          }}
        />
      </div>
    </PageShell>
  );
}
