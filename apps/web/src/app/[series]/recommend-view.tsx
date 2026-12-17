"use client";

// 추천 목록 화면 공통: 제목(+ 추천템 올리기) · 종류 칩(전체·덕후 추천템·덕질템·정보 소개…) · 격자 · 소개 요청 상자.
// 전체(/recommend)와 종류별(/pick 등)이 같은 모양을 쓴다. 칩은 페이지를 다시 불러오지 않고 아래 목록만 거른다
// (주소는 바꿔 둬서 공유·뒤로 가기에 맞는다). 덕후 추천템을 고르면 분류(진열·수납·꾸미기·외출)로 한 번 더 거른다.
import { useState } from "react";
import { Button, EmptyState, Tag, TagGroup } from "@otbon/react";
import { PostGrid } from "@/components/post-grid";
import { TextFilter } from "@/components/text-filter";
import { PlusIcon } from "@/components/icons";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import type { PostCard, SeriesSummary } from "@/lib/content";
import type { PickCard } from "@/lib/brag";
import styles from "./page.module.css";

export const ALL_KEY = "@all";
export const MEMBERS_KEY = "@members";

const CATEGORIES = [
  { id: "all", label: "전체" },
  { id: "display", label: "진열" },
  { id: "storage", label: "수납" },
  { id: "deco", label: "꾸미기" },
  { id: "outing", label: "외출" },
] as const;
type CategoryKey = (typeof CATEGORIES)[number]["id"];

type Props = { current: string; posts: PostCard[]; picks: PickCard[]; series: SeriesSummary[] };

export function RecommendView({ current, posts, picks, series }: Props) {
  const [picked, setPicked] = useState(current);
  const [category, setCategory] = useState<CategoryKey>("all");
  const options = [
    { slug: ALL_KEY, name: "전체", href: "/recommend" },
    { slug: MEMBERS_KEY, name: "덕후 추천템", href: "/recommend?show=members" },
    ...series.map((s) => ({ slug: s.slug, name: s.name, href: `/${s.slug}` })),
  ];
  const active = options.find((o) => o.slug === picked) ?? options[0];
  const all = [...picks, ...posts].sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
  const shown =
    active.slug === ALL_KEY
      ? all
      : active.slug === MEMBERS_KEY
        ? picks.filter((p) => category === "all" || p.category === category)
        : posts.filter((p) => p.seriesName === active.name);

  return (
    <>
      <div className={styles.headRow}>
        <div className={styles.head}>
          <h1 className={styles.title}>추천</h1>
          <p className={styles.caption}>덕후들이 직접 써 보고 고른 덕질템과 덕질 정보예요</p>
        </div>
        {MEMBERS_ENABLED ? (
          <Button href="/recommend/new" variant="secondary" size="sm" iconStart={<PlusIcon />}>
            내 추천템 올리기
          </Button>
        ) : null}
      </div>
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
          setCategory("all");
          window.history.replaceState(window.history.state, "", next.href);
        }}
      >
        {options.map((s) => (
          <Tag key={s.slug} id={s.slug}>
            {s.name}
          </Tag>
        ))}
      </TagGroup>
      <div className={styles.countRow}>
        <p className={styles.count}>
          {active.name} {shown.length}개
        </p>
        {active.slug === MEMBERS_KEY ? <TextFilter label="추천템 분류" options={CATEGORIES} value={category} onChange={setCategory} /> : null}
      </div>
      {shown.length ? (
        <PostGrid posts={shown} label={active.name} />
      ) : (
        <EmptyState
          title={active.slug === MEMBERS_KEY ? "아직 올라온 추천템이 없어요" : "아직 게시물이 없어요"}
          description={active.slug === MEMBERS_KEY ? "직접 써 보고 좋았던 진열·수납·꾸미기·외출템을 올려 주세요." : undefined}
        />
      )}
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
