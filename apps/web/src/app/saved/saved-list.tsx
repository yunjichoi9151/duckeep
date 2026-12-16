"use client";

// 저장 목록(이 기기): 게시물·일정·등록한 최애. 로그인한 회원은 계정과도 맞춘다.
import { Button, EmptyState, List, ListItem, TabPanel, Tabs, TextButton } from "@otbon/react";
import { formatPeriod } from "@duckeep/shared";
import { PostList } from "@/components/post-list";
import { favoriteTags, removeSaved, savedSchedules, useSavedPosts } from "@/lib/saved";
import { useMember } from "@/components/member/use-member";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import styles from "./page.module.css";

export function SavedList() {
  const { ready, userId } = useMember();
  const posts = useSavedPosts();
  const schedules = savedSchedules.useList();
  const favorites = favoriteTags.useList();

  return (
    <>
      <Tabs
        items={[
          { id: "schedules", label: "일정", count: schedules.length },
          { id: "favorites", label: "관심 작품", count: favorites.length },
          { id: "posts", label: "추천", count: posts.length },
        ]}
        // 처음 열 때는 저장한 것이 있는 첫 탭(일정 → 최애 → 추천)
        defaultSelectedId={schedules.length ? "schedules" : favorites.length ? "favorites" : posts.length ? "posts" : "schedules"}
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
            <List aria-label="저장한 일정">
              {[...schedules]
                .sort((a, b) => a.startsOn.localeCompare(b.startsOn))
                .map((s) => (
                  <ListItem key={s.id} href={s.href} title={s.title} description={formatPeriod(s.startsOn, s.endsOn)} />
                ))}
            </List>
          ) : (
            <Empty title="아직 저장한 일정이 없어요" description="일정 화면의 ‘저장’을 누르면 여기에 모여요." href="/schedule" action="일정 보러 가기" />
          )}
        </TabPanel>
        <TabPanel id="favorites">
          {favorites.length ? (
            <List aria-label="관심 작품">
              {favorites.map((f) => (
                <ListItem
                  key={f.id}
                  href={`/tag/${encodeURIComponent(f.id)}`}
                  title={`#${f.id}`}
                  description={f.kind === "work" ? "작품" : "캐릭터"}
                />
              ))}
            </List>
          ) : (
            <Empty
              title="아직 고른 관심 작품이 없어요"
              description="홈이나 일정 화면에서 관심 작품을 고르면 그 작품 일정을 먼저 보여 주고 알림으로도 알려 드려요."
              href="/schedule"
              action="일정 보러 가기"
            />
          )}
        </TabPanel>
      </Tabs>
      <p className={styles.note}>
        {MEMBERS_ENABLED && ready && userId ? (
          "계정에 함께 저장돼서 로그인한 다른 기기에서도 보여요. "
        ) : MEMBERS_ENABLED && ready ? (
          <>
            지금은 이 기기에만 저장돼요.{" "}
            <TextButton href="/login?next=%2Fsaved" isInline>
              로그인
            </TextButton>
            하면 다른 기기에서도 이어 보고, 저장한 일정을 알림으로 받아요.{" "}
          </>
        ) : (
          "이 기기에만 저장돼요. 브라우저 기록을 지우면 함께 지워져요. "
        )}
        {posts.length || schedules.length || favorites.length ? (
          <TextButton
            variant="neutral"
            isInline
            onPress={() => {
              if (!window.confirm("저장한 일정·관심 작품·추천 글을 모두 지울까요?")) return;
              posts.forEach((p) => removeSaved(p.id));
              savedSchedules.replaceAll([]);
              favoriteTags.replaceAll([]);
            }}
          >
            모두 지우기
          </TextButton>
        ) : null}
      </p>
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
