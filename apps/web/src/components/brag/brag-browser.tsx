"use client";

// 굿즈 자랑 목록: 최애(태그) 칩으로 거르고, 인기·최신으로 정렬한다.
import { useState } from "react";
import { EmptyState, SegmentedControl, Tag, TagGroup } from "@otbon/react";
import { byPopular, type RankedBrag } from "@/lib/brag-rank";
import { BragCardGrid } from "./brag-card";
import styles from "./brag-browser.module.css";

const ALL = "__all";

export function BragBrowser({ brags }: { brags: RankedBrag[] }) {
  const [tag, setTag] = useState(ALL);
  const [sort, setSort] = useState<"popular" | "latest">("popular");
  // 자주 달린 태그 순으로 칩 10개
  const counts = new Map<string, number>();
  for (const b of brags) for (const t of b.tags) if (t.kind !== "brand") counts.set(t.name, (counts.get(t.name) ?? 0) + 1);
  const tags = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([n]) => n);

  const list = brags.filter((b) => tag === ALL || b.tags.some((t) => t.name === tag));
  const sorted = sort === "popular" ? [...list].sort(byPopular) : list;

  return (
    <div className={styles.wrap}>
      <div className={styles.controls}>
        {tags.length ? (
          <div className={styles.chips}>
            <TagGroup label="작품으로 거르기" selectionMode="single" disallowEmptySelection selectedKeys={[tag]} onSelectionChange={(k) => setTag(([...k][0] as string) ?? ALL)}>
              {[
                <Tag key={ALL} id={ALL}>
                  전체
                </Tag>,
                ...tags.map((t) => (
                  <Tag key={t} id={t}>
                    {t}
                  </Tag>
                )),
              ]}
            </TagGroup>
          </div>
        ) : null}
        <SegmentedControl
          label="정렬"
          size="sm"
          items={[
            { id: "popular", label: "인기" },
            { id: "latest", label: "최신" },
          ]}
          value={sort}
          onChange={(v) => setSort(v as "popular" | "latest")}
        />
      </div>
      {sorted.length ? <BragCardGrid brags={sorted} /> : <EmptyState title="이 작품의 자랑은 아직 없어요" />}
    </div>
  );
}
