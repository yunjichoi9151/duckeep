"use client";

import { Button, EmptyState, TextButton } from "@otbon/react";
import { PostList } from "@/components/post-list";
import { removeSaved, useSavedPosts } from "@/lib/saved";
import styles from "./page.module.css";

export function SavedList() {
  const saved = useSavedPosts();
  if (!saved.length) {
    return (
      <div className={styles.empty}>
        <EmptyState
          title="아직 찜한 게시물이 없어요"
          description="게시물 화면의 ‘찜’을 누르면 여기에 모여요. 이 휴대폰(브라우저)에만 저장돼요."
          action={
            <Button href="/" variant="outline">
              게시물 보러 가기
            </Button>
          }
        />
      </div>
    );
  }
  return (
    <>
      <PostList
        label="찜한 게시물"
        posts={saved.map((p) => ({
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
      <p className={styles.note}>
        찜은 이 기기에만 저장돼요. 브라우저 기록을 지우면 함께 지워져요.{" "}
        <TextButton
          variant="neutral"
          isInline
          onPress={() => {
            if (window.confirm("찜한 게시물을 모두 지울까요?")) saved.forEach((p) => removeSaved(p.id));
          }}
        >
          모두 지우기
        </TextButton>
      </p>
    </>
  );
}
