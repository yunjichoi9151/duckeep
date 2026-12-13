import type { Metadata } from "next";
import { Suspense } from "react";
import { after, connection } from "next/server";
import { EmptyState, Skeleton, Tag, TagGroup } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { PostList } from "@/components/post-list";
import { SearchForm } from "@/components/search-form";
import { searchContent } from "@/lib/content";
import { isOwnerRequest, logEvent } from "@/lib/events";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "검색", robots: { index: false, follow: true } };

type SearchParams = Promise<{ q?: string | string[] }>;

// 검색어는 요청마다 달라서 결과 부분만 요청 때 그린다. 틀(머리글·바닥글)은 미리 만들어 둔다.
export default function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <PageShell>
      <Suspense fallback={<SearchFallback />}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function SearchResults({ searchParams }: { searchParams: SearchParams }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim().slice(0, 100) ?? "";
  const { posts, tags } = await searchContent(q);
  const total = posts.length;

  if (q) {
    // 기록은 요청마다 한 번씩. 미리 만들어 두는 화면에 섞이지 않게 요청 시점으로 미룬다.
    await connection();
    if (!(await isOwnerRequest())) after(() => logEvent({ kind: "search", query: q, result_count: total, source: "other" }));
  }

  return (
    <>
      <SearchForm defaultValue={q} autoFocus={!q} />
      {!q ? (
        <p className={styles.hint}>캐릭터·작품·상품 이름을 넣어 보세요. 예: 우사기, 치이카와</p>
      ) : (
        <>
          <h1 className={styles.heading}>
            ‘{q}’ 검색 결과 <span className={styles.count}>{total}개</span>
          </h1>
          {tags.length ? (
            <TagGroup label="관련 태그">
              {tags.map((t) => (
                <Tag key={t.id} id={t.id} href={`/tag/${encodeURIComponent(t.name)}`}>
                  {`#${t.name}`}
                </Tag>
              ))}
            </TagGroup>
          ) : null}
          {posts.length ? (
            <PostList posts={posts} />
          ) : (
            <div className={styles.empty}>
              <EmptyState
                title="찾는 게시물이 없어요"
                description="다른 이름이나 짧은 단어로 찾아보세요. 일본어 이름으로도 찾을 수 있어요."
                announce
              />
            </div>
          )}
        </>
      )}
    </>
  );
}

function SearchFallback() {
  return (
    <>
      <SearchForm />
      <Skeleton lines={3} />
    </>
  );
}
