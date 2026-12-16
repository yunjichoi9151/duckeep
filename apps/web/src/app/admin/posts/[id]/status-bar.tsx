"use client";

// 게시물 고치기 화면 위쪽: 공개 상태와 바로 쓰는 버튼(공개·예약 공개, 미리보기).
import { useState, useTransition } from "react";
import { Badge, Button, DatePicker, TimePicker, toast } from "@otbon/react";
import { schedulePost, setPostStatus } from "@/app/admin/actions";
import { CalendarIcon } from "@/components/icons";
import { formatSeoulDateTime, STATUS_LABEL, STATUS_TONE, type ViewStatus } from "../status";
import styles from "./page.module.css";

type Props = {
  id: number;
  status: ViewStatus;
  publishedAt: string | null;
  publicPath: string | null;
  itemCount: number;
};

const STATUS_TEXT: Record<ViewStatus, string> = {
  draft: "나만 볼 수 있어요",
  hidden: "방문자에게 안 보여요",
  published: "방문자에게 보여요",
  scheduled: "예약한 시각에 방문자에게 보여요",
};

/** 지금(서울)에서 한 시간 뒤 정각. 날짜·시간 입력칸 기본값 */
function defaultWhen(): string {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const v = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${v("year")}-${v("month")}-${v("day")}T${v("hour") === "24" ? "00" : v("hour")}:00`;
}

export function StatusBar({ id, status, publishedAt, publicPath, itemCount }: Props) {
  const [pending, start] = useTransition();
  const [scheduling, setScheduling] = useState(false);
  const [when, setWhen] = useState("");

  const run = (job: () => Promise<{ ok: boolean; message: string }>, after?: () => void) =>
    start(async () => {
      const result = await job();
      toast.show({ message: result.message, icon: result.ok ? "success" : "error" });
      if (result.ok) after?.();
    });

  const openSchedule = () => {
    setWhen((w) => w || defaultWhen());
    setScheduling(true);
  };

  return (
    <div className={styles.statusBar}>
      <div className={styles.bar}>
        <span className={styles.statusText}>
          <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>
          {status === "scheduled" && publishedAt ? `${formatSeoulDateTime(publishedAt)}에 공개돼요` : STATUS_TEXT[status]}
        </span>
        <Button href={`/admin/posts/${id}/preview`} variant="outline">
          미리보기
        </Button>
      </div>

      <div className={styles.barActions}>
        {status === "draft" || status === "hidden" ? (
          <>
            <Button onPress={() => run(() => setPostStatus(id, "published"))} isPending={pending}>
              지금 공개
            </Button>
            {status === "draft" && !scheduling ? (
              <Button variant="secondary" iconStart={<CalendarIcon />} onPress={openSchedule}>
                예약 공개
              </Button>
            ) : null}
          </>
        ) : null}

        {status === "scheduled" ? (
          <>
            <Button onPress={() => run(() => setPostStatus(id, "published"))} isPending={pending}>
              지금 공개
            </Button>
            {!scheduling ? (
              <Button variant="secondary" iconStart={<CalendarIcon />} onPress={openSchedule}>
                시각 바꾸기
              </Button>
            ) : null}
            <Button variant="ghost" onPress={() => run(() => setPostStatus(id, "draft"))} isPending={pending}>
              예약 취소
            </Button>
          </>
        ) : null}

        {status === "published" ? (
          <>
            {publicPath ? (
              <Button href={publicPath} variant="outline" isExternal>
                공개 화면
              </Button>
            ) : null}
            <Button variant="ghost" onPress={() => run(() => setPostStatus(id, "hidden"))} isPending={pending}>
              숨기기
            </Button>
          </>
        ) : null}

        {status === "hidden" ? (
          <Button variant="ghost" onPress={() => run(() => setPostStatus(id, "draft"))} isPending={pending}>
            초안으로
          </Button>
        ) : null}
      </div>

      {scheduling ? (
        <div className={styles.schedule}>
          {/* 날짜·시간은 'YYYY-MM-DDTHH:mm' 하나로 들고 있다가 두 칸으로 나눠 보여 준다 */}
          <div className={styles.dateRow}>
            <DatePicker
              label="공개할 날짜"
              value={when.slice(0, 10) || null}
              minValue={defaultWhen().slice(0, 10)}
              onChange={(d) => d && setWhen(`${d}T${when.slice(11, 16) || "09:00"}`)}
              className={styles.dateCell}
            />
            <TimePicker
              label="시간 (한국 시간)"
              value={when.slice(11, 16) || null}
              minuteStep={10}
              onChange={(t) => t && setWhen(`${when.slice(0, 10)}T${t}`)}
              className={styles.dateCell}
            />
          </div>
          <div className={styles.barActions}>
            <Button onPress={() => run(() => schedulePost(id, when), () => setScheduling(false))} isPending={pending}>
              이때 공개
            </Button>
            <Button variant="ghost" onPress={() => setScheduling(false)}>
              닫기
            </Button>
          </div>
          <p className={styles.note}>정한 시각이 되면 방문자에게 보여요.</p>
        </div>
      ) : null}

      {status === "draft" && itemCount === 0 ? <p className={styles.note}>아직 아이템이 없어요. 아이템을 넣은 뒤 공개하는 걸 추천해요.</p> : null}
    </div>
  );
}
