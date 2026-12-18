"use client";

// 신고. 회원만 할 수 있다. 서로 다른 회원 3명이 신고하면 바로 가려지고 운영자가 확인한다.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog, IconButton, Menu, Select, TextArea, TextButton, toast } from "@otbon/react";
import { reportTarget } from "@/app/schedule/actions";
import { FlagIcon, MoreIcon } from "@/components/icons";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import { REPORT_REASONS, type ReportReason } from "@/lib/report-reasons";
import { useMember } from "./use-member";
import styles from "./report-button.module.css";

const OPTIONS = Object.entries(REPORT_REASONS).map(([value, label]) => ({ value, label }));

/** asMenu면 "⋯" 버튼을 누르면 열리는 메뉴 안에 신고를 둔다(제목 옆처럼 자주 안 쓰는 행동을 숨길 때) */
export function ReportButton({ kind, id, path, asMenu = false }: { kind: "schedule" | "brag" | "note"; id: number; path: string; asMenu?: boolean }) {
  const { userId } = useMember();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [detail, setDetail] = useState("");

  if (!MEMBERS_ENABLED) return null;
  const start = () => (userId ? setOpen(true) : router.push(`/login?next=${encodeURIComponent(path)}`));

  return (
    <>
      {asMenu ? (
        <Menu
          label="더 보기"
          placement="bottom end"
          trigger={<IconButton icon={<MoreIcon />} accessibilityLabel="더 보기" variant="ghost" />}
          items={[{ id: "report", label: "신고하기", icon: <FlagIcon /> }]}
          onAction={() => start()}
        />
      ) : (
        <TextButton variant="neutral" size="sm" iconStart={<FlagIcon />} onPress={start}>
          신고
        </TextButton>
      )}
      <Dialog
        isOpen={open}
        onOpenChange={setOpen}
        variant="confirm"
        title="무엇이 문제인가요?"
        description="신고한 사람은 다른 사람에게 보이지 않아요."
        confirmLabel="신고하기"
        cancelLabel="취소"
        onConfirm={async () => {
          if (!reason) {
            toast.show({ message: "신고 이유를 골라 주세요", icon: "error" });
            throw new Error("no reason");
          }
          const res = await reportTarget(kind, id, reason, detail.trim());
          toast.show({ message: res.message ?? "", icon: res.ok ? "success" : "error" });
          if (!res.ok) throw new Error(res.message);
          setReason(null);
          setDetail("");
        }}
      >
        <div className={styles.fields}>
        <Select label="이유" options={OPTIONS} value={reason} onChange={(v) => setReason((v as ReportReason) ?? null)} placeholder="골라 주세요" />
        <TextArea label="자세히 (선택)" value={detail} onChange={setDetail} maxLength={300} placeholder="어디가 틀렸는지 알려 주면 빨리 고칠 수 있어요" />
        </div>
      </Dialog>
    </>
  );
}
