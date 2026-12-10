import { EmptyState, TextButton } from "@otbon/react";
import { PageShell } from "@/components/page-shell";

export default function NotFound() {
  return (
    <PageShell>
      <EmptyState
        title="찾는 페이지가 없어요"
        description="주소가 바뀌었거나 아직 공개되지 않은 게시물일 수 있어요."
        action={<TextButton href="/">홈으로</TextButton>}
      />
    </PageShell>
  );
}
