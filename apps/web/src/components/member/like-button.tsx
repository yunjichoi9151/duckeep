"use client";

// 좋아요. 회원만 누를 수 있고, 수는 누구나 본다(누가 눌렀는지는 알려 주지 않는다).
// 로그인 전에 누르면 로그인 화면으로 보낸다. 회원 기능이 꺼져 있으면 그리지 않는다.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@otbon/react";
import styles from "./like-button.module.css";
import { HeartIcon } from "@/components/icons";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import { browserClient, useMember } from "./use-member";

export function LikeButton({ kind, id, path }: { kind: "schedule" | "brag"; id: number; path: string }) {
  const { ready, userId } = useMember();
  const router = useRouter();
  const [count, setCount] = useState<number | null>(null);
  const [liked, setLiked] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!MEMBERS_ENABLED || !ready) return;
    let alive = true;
    const supabase = browserClient();
    supabase.rpc("like_counts", { p_kind: kind, p_ids: [id] }).then(({ data }) => {
      if (alive) setCount(data?.[0]?.likes ?? 0);
    });
    if (userId) {
      supabase
        .from("likes")
        .select("target_id")
        .eq("target_kind", kind)
        .eq("target_id", id)
        .maybeSingle()
        .then(({ data }) => {
          if (alive) setLiked(!!data);
        });
    }
    return () => {
      alive = false;
    };
  }, [kind, id, ready, userId]);

  if (!MEMBERS_ENABLED) return null;

  async function toggle() {
    if (!userId) {
      router.push(`/login?next=${encodeURIComponent(path)}`);
      return;
    }
    setPending(true);
    const supabase = browserClient();
    const next = !liked;
    const { error } = next
      ? await supabase.from("likes").insert({ target_kind: kind, target_id: id })
      : await supabase.from("likes").delete().eq("target_kind", kind).eq("target_id", id);
    setPending(false);
    if (error && error.code !== "23505") {
      toast.show({
        message: error.code === "42501" ? "활동명을 정한 회원만 누를 수 있어요" : "반영하지 못했어요. 잠시 후 다시 시도해 주세요",
        icon: "error",
      });
      return;
    }
    setLiked(next);
    setCount((c) => Math.max(0, (c ?? 0) + (next ? 1 : -1)));
  }

  return (
    <button type="button" className={`${styles.like} ${liked ? styles.on : ""}`} aria-pressed={liked} aria-busy={pending} disabled={pending} onClick={toggle}>
      <HeartIcon filled={liked} />
      <span>{count ? `좋아요 ${count.toLocaleString("ko-KR")}` : "좋아요"}</span>
    </button>
  );
}
