"use client";

// 추천 목록 화면 공통: 제목, 종류 칩(전체·덕질템·정보 소개…), 게시물 격자, 소개 요청 상자.
// 전체(/recommend)와 종류별(/pick 등)이 같은 모양을 쓴다. 칩은 페이지를 다시 불러오지 않고 아래 목록만 거른다
// (주소는 바꿔 둬서 공유·뒤로 가기에 맞는다).
import { useState } from "react";
import { Button, EmptyState, Tag, TagGroup } from "@otbon/react";
import { PostGrid } from "@/components/post-grid";
import type { PostCard, SeriesSummary } from "@/lib/content";
import styles from "./page.module.css";

export const ALL_KEY = "@all";

type Props = { current: string; posts: PostCard[]; series: SeriesSummary[] };

export function RecommendView({ current, posts, series }: Props) {
  const [picked, setPicked] = useState(current);
  const options = [{ slug: ALL_KEY, name: "전체", href: "/recommend" }, ...series.map((s) => ({ slug: s.slug, name: s.name, href: `/${s.slug}` }))];
  const active = options.find((o) => o.slug === picked) ?? options[0];
  const shown = active.slug === ALL_KEY ? posts : posts.filter((p) => p.seriesName === active.name);

  return (
    <>
      <div className={styles.head}>
        <h1 className={styles.title}>추천</h1>
        <p className={styles.caption}>덕질에 도움이 될 만한 덕질템·굿즈·장소를 모아 소개해요</p>
      </div>
      {series.length > 1 ? (
        <TagGroup
          label="추천 종류"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[active.slug]}
          onSelectionChange={(keys) => {
            const key = String([...keys][0] ?? ALL_KEY);
            const next = options.find((o) => o.slug === key);
            if (!next) return;
            setPicked(key);
            window.history.replaceState(window.history.state, "", next.href);
          }}
        >
          {options.map((s) => (
            <Tag key={s.slug} id={s.slug}>
              {s.name}
            </Tag>
          ))}
        </TagGroup>
      ) : null}
      <p className={styles.count}>
        {active.name} {shown.length}개
      </p>
      {shown.length ? <PostGrid posts={shown} label={active.name} /> : <EmptyState title="아직 게시물이 없어요" />}
      <div className={styles.suggest}>
        <div>
          <b>소개해 줬으면 하는 게 있나요?</b>
          <p>소개됐으면 하는 덕질템이나 장소를 알려 주시면 확인 후 소개해요</p>
        </div>
        <Button href="/contact" variant="secondary" size="sm">
          알려 주기
        </Button>
      </div>
    </>
  );
}
