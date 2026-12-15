import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { EmptyState, Skeleton, TabPanel, Tabs, Tag, TagGroup } from "@otbon/react";
import { TAG_KIND_LABEL } from "@duckeep/shared";
import { PageShell } from "@/components/page-shell";
import { PostList } from "@/components/post-list";
import { getPopularTagNames, getSchedules, getTagPosts, type TagPage } from "@/lib/content";
import { FavoriteButton } from "@/components/schedule/favorite-button";
import { TagSchedules } from "@/components/schedule/tag-schedules";
import styles from "./page.module.css";

type Params = { name: string };

const decode = (raw: string) => {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
};

export async function generateStaticParams(): Promise<Params[]> {
  const names = await getPopularTagNames();
  // 미리 만들 태그가 하나도 없을 때도 빌드가 되도록 자리 하나는 둔다(없는 태그는 404)
  return names.length ? names.map((name) => ({ name })) : [{ name: "duckeep" }];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const data = await getTagPosts(decode((await params).name));
  if (!data) return {};
  return {
    title: `#${data.name} 덕질템·장소 모음`,
    description: `${data.name} 관련 게시물 ${data.posts.length}개. Duckeep에서 소개한 덕질템·굿즈·장소를 모아 봤어요.`,
    alternates: { canonical: `/tag/${encodeURIComponent(data.name)}` },
  };
}

// 태그 모아보기(예: /tag/하이큐). 게시물 화면과 검색의 태그를 누르면 온다. 공유하기 좋은 주소.
export default function TagPage({ params }: { params: Promise<Params> }) {
  return (
    <PageShell>
      <Suspense fallback={<Skeleton lines={3} />}>
        <TagContent params={params} />
      </Suspense>
    </PageShell>
  );
}

async function TagContent({ params }: { params: Promise<Params> }) {
  const name = decode((await params).name);
  const [data, all] = await Promise.all([getTagPosts(name), getSchedules()]);
  if (!data) notFound();
  // 이 태그(작품이면 속한 캐릭터까지)가 달린 일정
  const schedules = all.filter((s) => s.tags.some((t) => t.name === data.name || t.work === data.name));
  const fandom = data.kind === "work" || data.kind === "character";
  return (
    <>
      <div className={styles.head}>
        {data.kind !== "other" ? <p className={styles.kind}>{TAG_KIND_LABEL[data.kind]}</p> : null}
        <h1 className={styles.title}>
          #{data.name} <span className={styles.count}>{data.posts.length}개</span>
        </h1>
        {data.aliases.length ? <p className={styles.aliases}>같은 말: {data.aliases.join(", ")}</p> : null}
        {data.work ? (
          <TagGroup label="작품">
            <Tag id={data.work} href={`/tag/${encodeURIComponent(data.work)}`}>{`#${data.work}`}</Tag>
          </TagGroup>
        ) : null}
        {data.characters.length ? (
          <TagGroup label="캐릭터">
            {data.characters.map((c) => (
              <Tag key={c} id={c} href={`/tag/${encodeURIComponent(c)}`}>
                {`#${c}`}
              </Tag>
            ))}
          </TagGroup>
        ) : null}
        {fandom ? (
          <div>
            <FavoriteButton name={data.name} kind={data.kind as "work" | "character"} />
          </div>
        ) : null}
      </div>
      {schedules.length ? (
        <Tabs
          items={[
            { id: "schedules", label: "일정", count: schedules.length },
            { id: "posts", label: "게시물", count: data.posts.length },
          ]}
          defaultSelectedId="schedules"
          accessibilityLabel={`#${data.name} 일정과 게시물`}
        >
          <TabPanel id="schedules">
            <TagSchedules schedules={schedules} name={data.name} />
          </TabPanel>
          <TabPanel id="posts">
            <TagPosts data={data} />
          </TabPanel>
        </Tabs>
      ) : (
        <TagPosts data={data} />
      )}
    </>
  );
}

function TagPosts({ data }: { data: TagPage }) {
  return data.posts.length ? (
    <PostList posts={data.posts} label={`#${data.name} 게시물`} />
  ) : (
    <div className={styles.empty}>
      <EmptyState title="아직 공개한 게시물이 없어요" />
    </div>
  );
}
