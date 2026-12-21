import type { Metadata } from "next";
import { Suspense } from "react";
import { after, connection } from "next/server";
import { EmptyState, Skeleton, Tag, TagGroup } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { PostList } from "@/components/post-list";
import { SearchForm } from "@/components/search-form";
import { searchContent } from "@/lib/content";
import { getBragsWithLikes } from "@/lib/brag";
import { ScheduleRows } from "@/components/schedule/schedule-rows";
import { BragCardGrid } from "@/components/brag/brag-card";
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
  const [{ posts, tags, schedules }, allBrags] = await Promise.all([searchContent(q), q ? getBragsWithLikes(1000) : Promise.resolve([])]);
  // 굿즈 자랑: 굿즈 이름(한국어·일본어)·한마디·태그로 찾는다
  const needle = q.toLowerCase().replace(/\s+/g, "");
  const has = (v: string | null | undefined) => !!v && v.toLowerCase().replace(/\s+/g, "").includes(needle);
  const tagNames = new Set(tags.map((t) => t.name));
  const brags = q
    ? allBrags.filter((b) => has(b.nameKo) || has(b.nameJa) || has(b.body) || b.tags.some((t) => has(t.name) || tagNames.has(t.name))).slice(0, 8)
    : [];
  const total = posts.length + schedules.length + brags.length;

  if (q) {
    // 기록은 요청마다 한 번씩. 미리 만들어 두는 화면에 섞이지 않게 요청 시점으로 미룬다.
    await connection();
    if (!(await isOwnerRequest())) after(() => logEvent({ kind: "search", query: q, result_count: total, source: "other" }));
  }

  return (
    <>
      {/* 좁은 화면만: 넓은 화면은 머리글 검색칸에서 입력하고 여기엔 결과만 보여 준다 */}
      <div className={styles.narrowSearch}>
        <SearchForm defaultValue={q} autoFocus={!q} />
      </div>
      {!q ? (
        <p className={styles.hint}>작품·캐릭터·굿즈 이름이나 장소를 넣어 보세요. 예: 우사기, 하이큐, 홍대</p>
      ) : (
        <div className={styles.results}>
          {/* 머리: 검색어 + 결과 수(번개장터처럼 작은 초록 숫자) + 관련 태그 */}
          <div className={styles.head}>
            <h1 className={styles.heading}>
              <span className={styles.query}>‘{q}’</span> 검색 결과
              {total ? <span className={styles.total}>{total}개</span> : null}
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
          </div>
          {/* 일정 → 추천 → 굿즈 자랑 순. 찾은 것이 있는 묶음만 보여 준다 */}
          {schedules.length ? (
            <section className={styles.group} aria-labelledby="found-schedules">
              <h2 id="found-schedules" className={styles.groupTitle}>
                일정 <span className={styles.groupCount}>{schedules.length}</span>
              </h2>
              <ScheduleRows items={schedules} />
            </section>
          ) : null}
          {posts.length ? (
            <section className={styles.group} aria-labelledby="found-posts">
              <h2 id="found-posts" className={styles.groupTitle}>
                추천 <span className={styles.groupCount}>{posts.length}</span>
              </h2>
              <PostList posts={posts} />
            </section>
          ) : null}
          {brags.length ? (
            <section className={styles.group} aria-labelledby="found-brags">
              <h2 id="found-brags" className={styles.groupTitle}>
                굿즈 자랑 <span className={styles.groupCount}>{brags.length}</span>
              </h2>
              <BragCardGrid brags={brags} columns={2} />
            </section>
          ) : null}
          {!total ? (
            <div className={styles.empty}>
              <EmptyState
                title="찾는 결과가 없어요"
                description="다른 이름이나 짧은 단어로 찾아보세요. 줄임말(예: 히로아카) 혹은 일본어 이름으로도 찾을 수 있어요."
                announce
              />
            </div>
          ) : null}
        </div>
      )}
    </>
  );
}

function SearchFallback() {
  return (
    <>
      <div className={styles.narrowSearch}>
        <SearchForm />
      </div>
      <Skeleton lines={3} />
    </>
  );
}
