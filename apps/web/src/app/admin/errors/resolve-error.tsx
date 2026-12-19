"use client";

import { useTransition } from "react";
import { Button, toast } from "@otbon/react";
import { deleteClientError } from "@/app/admin/actions";

/** 고친 오류는 기록을 지운다. 다시 나면 새로 쌓인다 */
export function ResolveError({ fingerprint }: { fingerprint: string }) {
  const [pending, start] = useTransition();
  return (
    <div>
      <Button
        size="sm"
        variant="secondary"
        isPending={pending}
        onPress={() =>
          start(async () => {
            try {
              await deleteClientError(fingerprint);
              toast.show({ message: "기록을 지웠어요. 다시 나면 새로 쌓여요", icon: "success" });
            } catch {
              toast.show({ message: "지우지 못했어요", icon: "error" });
            }
          })
        }
      >
        고쳤어요
      </Button>
    </div>
  );
}
