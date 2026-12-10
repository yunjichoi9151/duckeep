import type { Metadata } from "next";
import { Badge, EmptyState, List, ListItem } from "@otbon/react";
import { PLACE_KIND_LABEL } from "@duckeep/shared";
import { AdminShell } from "@/components/admin/admin-shell";
import { ButtonLink } from "@/components/admin/button-link";
import { PlusIcon } from "@/components/icons";
import { requireAdmin } from "@/lib/admin";
import { listPlaces } from "@/lib/admin-data";
import styles from "../posts/[id]/page.module.css";

export const metadata: Metadata = { title: "장소", robots: { index: false, follow: false } };
export const instant = false;

export default async function AdminPlacesPage() {
  await requireAdmin();
  const places = await listPlaces();

  return (
    <AdminShell
      title="장소"
      back={{ href: "/admin", label: "관리" }}
      end={
        <ButtonLink href="/admin/places/new" iconStart={<PlusIcon />}>
          새 장소
        </ButtonLink>
      }
    >
      <p className={styles.note}>
        장소는 등록만 해서는 방문자에게 보이지 않아요. 게시물의 아이템에서 “장소”로 넣고 게시물을 공개하면 게시물과 지도에 나와요.
      </p>
      {places.length ? (
        <List aria-label="장소 목록">
          {places.map((p) => {
            const notes = [
              PLACE_KIND_LABEL[p.kind],
              p.lat == null ? "좌표 없음(지도에 안 보임)" : null,
              p.usedBy ? `게시물 ${p.usedBy}곳` : "아직 안 씀",
            ].filter(Boolean);
            return (
              <ListItem
                key={p.id}
                href={`/admin/places/${p.id}`}
                title={p.name}
                description={notes.join(" · ")}
                end={p.saved_to_list ? <Badge tone="success">목록 저장</Badge> : <Badge tone="warning">목록 미저장</Badge>}
              />
            );
          })}
        </List>
      ) : (
        <EmptyState
          title="아직 등록한 장소가 없어요"
          description="장소를 등록하면 게시물에 넣을 수 있고, 지도에 핀이 생겨요."
          action={<ButtonLink href="/admin/places/new">첫 장소 등록</ButtonLink>}
        />
      )}
    </AdminShell>
  );
}
