"use client";

// 저장 목록(이 기기): 저장한 일정·추천 글. 로그인한 회원은 계정과도 맞춘다.
// 관심 작품은 저장한 글이 아니라 홈·알림 설정이라 여기 두지 않는다(고르기 창에서 관리).
import { useState } from "react";
import { Button, Dialog, EmptyState, TabPanel, Tabs, TextButton, toast } from "@otbon/react";
import type { ScheduleCard } from "@/lib/content";
import { PosterCard } from "@/components/home/poster-card";
import homeStyles from "@/components/home/home.module.css";
import { PostList } from "@/components/post-list";
import { favoriteTags, removeSaved, savedSchedules, useSavedPosts } from "@/lib/saved";
import { useMember } from "@/components/member/use-member";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import styles from "./page.module.css";

export function SavedList({ cards }: { cards: ScheduleCard[] }) {
  const { ready, userId } = useMember();
  const posts = useSavedPosts();
  const favorites = new Set(favoriteTags.useList().map((f) => f.id));
  // 저장한 일정을 홈과 같은 포스터 카드로. 목록(최근 90일)에 없는 오래된 일정은 저장해 둔 이름·기간만으로 그린다
  const byId = new Map(cards.map((c) => [c.id, c]));
  // 목록은 최근 90일 안에 끝나는 공개 일정을 모두 담는다. 그 기간인데 목록에 없으면 삭제됐거나 숨겨진 일정이라
  // 눌러도 열리지 않으니 보여 주지 않는다(저장 기록은 그대로 둔다: 다시 공개되면 돌아온다)
  // 기준은 목록에서 가장 이른 끝날(오늘 날짜를 직접 읽지 않는다: 화면을 미리 그릴 때 날짜가 굳어 버린다)
  const recentEdge = cards.reduce((min, c) => {
    const end = c.endsOn ?? c.startsOn;
    return end < min ? end : min;
  }, "9999-99-99");
  const schedules = savedSchedules.useList().filter((s) => byId.has(s.id) || (s.endsOn ?? s.startsOn) < recentEdge);
  const savedCards: ScheduleCard[] = [...schedules]
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn))
    .map(
      (s) =>
        byId.get(s.id) ?? {
          id: s.id,
          href: s.href,
          kind: "event",
          title: s.title,
          startsOn: s.startsOn,
          endsOn: s.endsOn,
          startsAt: null,
          monthOnly: false,
          place: null,
          placeText: null,
          region: null,
          tags: [],
          thumbUrl: null,
          publishedAt: null,
        },
    );

  return (
    <>
      <Tabs
        items={[
          { id: "schedules", label: "일정", count: schedules.length },
          { id: "posts", label: "추천", count: posts.length },
        ]}
        // 처음 열 때는 저장한 것이 있는 첫 탭(일정 → 추천)
        defaultSelectedId={schedules.length ? "schedules" : posts.length ? "posts" : "schedules"}
        accessibilityLabel="저장한 것"
      >
        <TabPanel id="posts">
          {posts.length ? (
            <PostList
              label="저장한 추천 글"
              posts={posts.map((p) => ({
                id: p.id,
                href: p.href,
                title: p.title,
                summary: "",
                // 예전에 찜한 항목에 남은 "굿즈 #002" 같은 번호는 떼고 보여 준다
                label: p.label?.replace(/\s*#\d+$/, "") ?? null,
                seriesName: "",
                coverUrl: p.thumbUrl,
                thumbUrl: p.thumbUrl,
                publishedAt: null,
              }))}
            />
          ) : (
            <Empty title="아직 저장한 추천 글이 없어요" description="추천 글 화면의 ‘저장’을 누르면 여기에 모여요." href="/recommend" action="추천 보러 가기" />
          )}
        </TabPanel>
        <TabPanel id="schedules">
          {schedules.length ? (
            <ul className={homeStyles.posterGrid} aria-label="저장한 일정">
              {savedCards.map((c) => (
                <PosterCard key={c.id} s={c} favorites={favorites} inGrid />
              ))}
            </ul>
          ) : (
            <Empty title="아직 저장한 일정이 없어요" description="일정 화면의 ‘저장’을 누르면 여기에 모여요." href="/schedule" action="일정 보러 가기" />
          )}
        </TabPanel>
      </Tabs>
      {/* 로그인 전에만: 이 기기에만 저장된다는 안내(로그인하면 계정에 저장되니 따로 말하지 않는다) */}
      {MEMBERS_ENABLED && ready && !userId ? (
        <p className={styles.note}>
          지금은 이 기기에만 저장돼요.{" "}
          <TextButton href="/login?next=%2Fsaved" isInline>
            로그인
          </TextButton>
          하면 다른 기기에서도 이어 보고, 저장한 일정을 알림으로 받아요.
        </p>
      ) : !MEMBERS_ENABLED ? (
        <p className={styles.note}>이 기기에만 저장돼요. 브라우저 기록을 지우면 함께 지워져요.</p>
      ) : null}
    </>
  );
}

function Empty({ title, description, href, action }: { title: string; description: string; href: string; action: string }) {
  return (
    <div className={styles.empty}>
      <EmptyState
        title={title}
        description={description}
        action={
          <Button href={href} variant="outline">
            {action}
          </Button>
        }
      />
    </div>
  );
}

/** 목록 맨 아래 "모두 지우기"(저장한 것이 있을 때만, 한 번 더 묻는다) */
export function ClearSaved() {
  const posts = useSavedPosts();
  const schedules = savedSchedules.useList();
  const [open, setOpen] = useState(false);
  if (!posts.length && !schedules.length) return null;
  return (
    <>
      <TextButton variant="neutral" size="sm" onPress={() => setOpen(true)}>
        모두 지우기
      </TextButton>
      <Dialog
        isOpen={open}
        onOpenChange={setOpen}
        variant="danger"
        title="저장한 것을 모두 지울까요?"
        description="저장한 일정·추천 글이 모두 지워지고 되돌릴 수 없어요."
        confirmLabel="모두 지우기"
        cancelLabel="취소"
        onConfirm={() => {
          posts.forEach((p) => removeSaved(p.id));
          savedSchedules.replaceAll([]);
          toast.show({ message: "모두 지웠어요", icon: "success" });
        }}
      />
    </>
  );
}
