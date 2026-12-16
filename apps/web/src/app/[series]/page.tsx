import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Button, EmptyState, Skeleton, Tag, TagGroup } from "@otbon/react";
import { PageShell } from "@/components/page-shell";
import { PostGrid } from "@/components/post-grid";
import { getSeriesList, getSeriesPosts } from "@/lib/content";
import styles from "./page.module.css";

type Params = { series: string };

export async function generateStaticParams(): Promise<Params[]> {
  const list = await getSeriesList();
  return list.length ? list.map((s) => ({ series: s.slug })) : [{ series: "pick" }];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const data = await getSeriesPosts((await params).series);
  return data ? { title: data.name, description: `${data.name} 게시물 ${data.posts.length}개` } : {};
}

// 추천(시리즈) 목록. 메뉴의 "추천"이 첫 시리즈로 오고, 위 칩으로 덕질템·굿즈 소개·정보 소개·장소 추천을 오간다.
export default function SeriesPage({ params }: { params: Promise<Params> }) {
  return (
    <PageShell width="wide">
      <Suspense fallback={<Skeleton lines={3} />}>
        <SeriesContent params={params} />
      </Suspense>
    </PageShell>
  );
}

async function SeriesContent({ params }: { params: Promise<Params> }) {
  const slug = (await params).series;
  const [data, series] = await Promise.all([getSeriesPosts(slug), getSeriesList()]);
  if (!data) notFound();
  return (
    <>
      <div className={styles.head}>
        <h1 className={styles.title}>추천</h1>
        <p className={styles.caption}>덕킵이 직접 써 보고, 가 보고 고른 것들이에요</p>
      </div>
      {series.length > 1 ? (
        <TagGroup label="추천 종류" selectionMode="single" disallowEmptySelection selectedKeys={[slug]}>
          {series.map((s) => (
            <Tag key={s.slug} id={s.slug} href={`/${s.slug}`}>
              {s.name}
            </Tag>
          ))}
        </TagGroup>
      ) : null}
      <p className={styles.count}>
        {data.name} {data.posts.length}개
      </p>
      {data.posts.length ? <PostGrid posts={data.posts} label={data.name} /> : <EmptyState title="아직 게시물이 없어요" />}
      <div className={styles.suggest}>
        <div>
          <b>소개해 줬으면 하는 게 있나요?</b>
          <p>써 보고 좋았던 덕질템이나 가 볼 만한 곳을 알려 주시면 확인 후 소개해요</p>
        </div>
        <Button href="/contact" variant="secondary" size="sm">
          알려 주기
        </Button>
      </div>
    </>
  );
}
