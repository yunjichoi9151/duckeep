import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState, Skeleton, TabPanel, Tabs, Tag, TagGroup } from "@otbon/react";
import { TAG_KIND_LABEL } from "@duckeep/shared";
import { PageShell } from "@/components/page-shell";
import { PostGrid } from "@/components/post-grid";
import { getPopularTagNames, getSchedules, getTagPosts, type TagPage } from "@/lib/content";
import { FavoriteButton } from "@/components/schedule/favorite-button";
import { TagSchedules } from "@/components/schedule/tag-schedules";
import { BragCardGrid } from "@/components/brag/brag-card";
import { getBragsWithLikes } from "@/lib/brag";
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
    <PageShell width="wide">
      <Suspense fallback={<Skeleton lines={3} />}>
        <TagContent params={params} />
      </Suspense>
    </PageShell>
  );
}

async function TagContent({ params }: { params: Promise<Params> }) {
  const name = decode((await params).name);
  const [data, all, allBrags] = await Promise.all([getTagPosts(name), getSchedules(), getBragsWithLikes(90)]);
  if (!data) notFound();
  // 이 태그(작품이면 속한 캐릭터까지)가 달린 일정
  const schedules = all.filter((s) => s.tags.some((t) => t.name === data.name || t.work === data.name));
  // 이 태그(작품이면 속한 캐릭터까지)가 달린 굿즈 자랑
  const names = new Set([data.name, ...data.characters]);
  const brags = allBrags.filter((b) => b.tags.some((t) => names.has(t.name)));
  const fandom = data.kind === "work" || data.kind === "character";
  const tabs = [
    schedules.length ? { id: "schedules", label: "일정", count: schedules.length } : null,
    { id: "posts", label: "게시물", count: data.posts.length },
    brags.length ? { id: "brags", label: "자랑", count: brags.length } : null,
  ].filter((t) => t !== null);
  return (
    <>
      {/* 머리: (분류 · 속한 작품) / 제목 + 오른쪽 즐겨찾기 / 같은 말 / 작품이면 캐릭터 칩.
          작품 링크를 칩으로 따로 두면 즐겨찾기 버튼과 모양이 겹쳐 보여서, 분류 줄 안의 글자 링크로 둔다 */}
      <div className={styles.head}>
        {data.kind !== "other" ? (
          <p className={styles.kind}>
            {TAG_KIND_LABEL[data.kind]}
            {data.work ? (
              <>
                {" · "}
                <Link href={`/tag/${encodeURIComponent(data.work)}`} className={styles.workLink}>
                  {data.work}
                </Link>
              </>
            ) : null}
          </p>
        ) : null}
        <div className={styles.titleRow}>
          <h1 className={styles.title}>#{data.name}</h1>
          {fandom ? <FavoriteButton name={data.name} kind={data.kind as "work" | "character"} /> : null}
        </div>
        {data.aliases.length ? <p className={styles.aliases}>같은 말: {data.aliases.join(", ")}</p> : null}
        {data.characters.length ? (
          <div className={styles.characters}>
            <TagGroup label="캐릭터">
              {data.characters.map((c) => (
                <Tag key={c} id={c} href={`/tag/${encodeURIComponent(c)}`}>
                  {`#${c}`}
                </Tag>
              ))}
            </TagGroup>
          </div>
        ) : null}
      </div>

      {tabs.length > 1 ? (
        <Tabs items={tabs} defaultSelectedId={tabs[0].id} accessibilityLabel={`#${data.name} 일정·게시물·자랑`}>
          {schedules.length ? (
            <TabPanel id="schedules">
              <TagSchedules schedules={schedules} name={data.name} />
            </TabPanel>
          ) : null}
          <TabPanel id="posts">
            <TagPosts data={data} />
          </TabPanel>
          {brags.length ? (
            <TabPanel id="brags">
              <BragCardGrid brags={brags} />
            </TabPanel>
          ) : null}
        </Tabs>
      ) : (
        <TagPosts data={data} />
      )}
    </>
  );
}

function TagPosts({ data }: { data: TagPage }) {
  return data.posts.length ? (
    <PostGrid posts={data.posts} label={`#${data.name} 게시물`} />
  ) : (
    <div className={styles.empty}>
      <EmptyState title="아직 공개한 게시물이 없어요" />
    </div>
  );
}
