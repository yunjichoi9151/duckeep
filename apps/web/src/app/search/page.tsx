import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { after, connection } from "next/server";
import { EmptyState, Skeleton, Tag, TagGroup } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { PostList } from "@/components/post-list";
import { SearchForm } from "@/components/search-form";
import { searchContent } from "@/lib/content";
import { logEvent } from "@/lib/events";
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
  const { posts, tags, numbered } = await searchContent(q);
  // 번호로 찾은 게시물은 위에 따로 보여 주고, 아래 목록에서는 뺀다
  const numberedIds = new Set(numbered.map((p) => p.id));
  const others = posts.filter((p) => !numberedIds.has(p.id));
  const total = numbered.length + others.length;

  if (q) {
    // 기록은 요청마다 한 번씩. 미리 만들어 두는 화면에 섞이지 않게 요청 시점으로 미룬다.
    await connection();
    after(() => logEvent({ kind: "search", query: q, result_count: total, source: "other" }));
    // "3", "#003", "덕질템 3"처럼 번호를 넣었고 딱 하나 맞으면 그 게시물로 바로 간다
    // (인스타 캡션의 "덕질템 #003"을 보고 프로필 링크로 들어온 사람)
    if (numbered.length === 1 && others.length === 0) redirect(numbered[0].href);
  }

  return (
    <>
      <SearchForm defaultValue={q} autoFocus={!q} />
      {!q ? (
        <p className={styles.hint}>캐릭터·작품·상품 이름이나 게시물 번호를 넣어 보세요. 예: 우사기, 치이카와, 3</p>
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
          {numbered.length ? (
            <section className={styles.section} aria-labelledby="numbered-title">
              <h2 id="numbered-title" className={styles.sectionTitle}>
                번호가 맞는 게시물
              </h2>
              <PostList posts={numbered} label="번호가 맞는 게시물" />
            </section>
          ) : null}
          {others.length ? (
            numbered.length ? (
              <section className={styles.section} aria-labelledby="others-title">
                <h2 id="others-title" className={styles.sectionTitle}>
                  이름이 맞는 게시물
                </h2>
                <PostList posts={others} />
              </section>
            ) : (
              <PostList posts={others} />
            )
          ) : numbered.length ? null : (
            <div className={styles.empty}>
              <EmptyState
                title="찾는 게시물이 없어요"
                description="다른 이름이나 짧은 단어로 찾아보세요. 일본어 이름이나 게시물 번호(예: 3)로도 찾을 수 있어요."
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
