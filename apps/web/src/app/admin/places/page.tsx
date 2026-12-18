import type { Metadata } from "next";
import { Badge, Button, EmptyState, List, ListItem } from "@otbon/react";
import { PLACE_KIND_LABEL } from "@duckeep/shared";
import { AdminShell } from "@/components/admin/admin-shell";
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
      back={{ href: "/admin", label: "대시보드" }}
      end={
        <Button href="/admin/places/new" size="sm" iconStart={<PlusIcon />}>
          새 장소
        </Button>
      }
    >
      <p className={styles.note}>
        장소는 저장하면 바로 지도에 나와요. 상설이 아닌 장소는 연결된 일정이 모두 끝나면 지도에서 숨겨져요.
      </p>
      {places.length ? (
        <List aria-label="장소 목록">
          {places.map((p) => {
            const notes = [
              p.byMember ? "회원이 추가" : null,
              PLACE_KIND_LABEL[p.kind],
              p.lat == null ? "좌표 없음(지도에 안 보임)" : null,
              p.usedBy || p.schedulesBy
                ? [p.usedBy ? `게시물 ${p.usedBy}곳` : null, p.schedulesBy ? `일정 ${p.schedulesBy}개` : null].filter(Boolean).join(" · ")
                : "아직 안 씀",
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
          action={<Button href="/admin/places/new">첫 장소 등록</Button>}
        />
      )}
    </AdminShell>
  );
}
