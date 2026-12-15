"use client";

// 찜(이 기기에 저장): 게시물·일정·즐겨찾기한 최애. 로그인한 회원은 계정과도 맞춘다.
import { Button, EmptyState, List, ListItem, TabPanel, Tabs, TextButton } from "@otbon/react";
import { formatPeriod } from "@duckeep/shared";
import { PostList } from "@/components/post-list";
import { favoriteTags, removeSaved, savedSchedules, useSavedPosts } from "@/lib/saved";
import styles from "./page.module.css";

export function SavedList() {
  const posts = useSavedPosts();
  const schedules = savedSchedules.useList();
  const favorites = favoriteTags.useList();

  return (
    <>
      <Tabs
        items={[
          { id: "posts", label: "게시물", count: posts.length },
          { id: "schedules", label: "일정", count: schedules.length },
          { id: "favorites", label: "최애", count: favorites.length },
        ]}
        defaultSelectedId="posts"
        accessibilityLabel="찜한 것"
      >
        <TabPanel id="posts">
          {posts.length ? (
            <PostList
              label="찜한 게시물"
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
            <Empty title="아직 찜한 게시물이 없어요" description="게시물 화면의 ‘찜’을 누르면 여기에 모여요." href="/" action="게시물 보러 가기" />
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
            <List aria-label="즐겨찾기한 최애">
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
              title="아직 즐겨찾기한 최애가 없어요"
              description="최애 페이지(태그)에서 ‘최애로 즐겨찾기’를 누르면 홈의 이번 주 일정에서 먼저 보여 줘요."
              href="/schedule"
              action="일정 보러 가기"
            />
          )}
        </TabPanel>
      </Tabs>
      <p className={styles.note}>
        찜은 이 기기에만 저장돼요. 브라우저 기록을 지우면 함께 지워져요.{" "}
        {posts.length || schedules.length || favorites.length ? (
          <TextButton
            variant="neutral"
            isInline
            onPress={() => {
              if (!window.confirm("찜한 게시물·일정·최애를 모두 지울까요?")) return;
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
        description={`${description} 이 휴대폰(브라우저)에만 저장돼요.`}
        action={
          <Button href={href} variant="outline">
            {action}
          </Button>
        }
      />
    </div>
  );
}
